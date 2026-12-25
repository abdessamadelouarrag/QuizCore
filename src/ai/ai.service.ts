import {
  Injectable,
  BadGatewayException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { AuthenticatedUser } from '../auth/guards/jwt-auth.guard.js';
import { Role } from '../users/enums/role.enum.js';
import { ClassesService } from '../classes/classes.service.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { AttemptsService } from '../quizzes/attempts.service.js';
import { GradeAnswerDto } from '../quizzes/dto/grade-answer.dto.js';
import { validateQuestion } from '../quizzes/validate-question.js';
import { QuestionType } from '../quizzes/schemas/question.schema.js';
import { GroqService } from './groq.service.js';
import { GenerateQuizDto } from './dto/generate-quiz.dto.js';
import { GeneratedQuizDto } from './dto/generated-quiz.dto.js';
import { GenerationType } from './enum/generation-type.enum.js';
import { quizPrompt } from './quiz-prompt.js';

@Injectable()
export class AiService {
  constructor(
    private readonly groq: GroqService,
    private readonly classes: ClassesService,
    private readonly quizzes: QuizzesService,
    private readonly attempts: AttemptsService,
  ) {}

  async generateQuiz(user: AuthenticatedUser, dto: GenerateQuizDto) {
    if (user.role !== Role.FORMATEUR)
      throw new ForbiddenException('Only formateurs can generate quizzes');
    if (dto.classId) await this.classes.findOwned(user.sub, dto.classId);
    const data = await this.groq.ask(quizPrompt(dto));
    const quiz = plainToInstance(GeneratedQuizDto, data);
    const errors = await validate(quiz, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length || quiz.questions.length !== dto.numberOfQuestions)
      throw new BadGatewayException('Invalid AI quiz or question count');
    this.checkQuestions(quiz, dto.type);
    if (!dto.classId) return quiz;
    return this.quizzes.createDraftWithQuestions(
      user.sub,
      user.role,
      dto.classId,
      quiz,
      quiz.questions,
    );
  }

  private checkQuestions(quiz: GeneratedQuizDto, type: GenerationType) {
    const statements = new Set<string>();
    let explainCount = 0;
    for (const question of quiz.questions) {
      try {
        validateQuestion(question);
      } catch (error) {
        if (error instanceof BadRequestException)
          throw new BadGatewayException(error.message);
        throw error;
      }
      if (type !== GenerationType.MIXED && String(question.type) !== type)
        throw new BadGatewayException('Unexpected question type');
      if (question.points < 1 || question.points > 5)
        throw new BadGatewayException('Invalid AI points');
      statements.add(question.statement.trim().toLowerCase());
      if (question.type === QuestionType.EXPLAIN) {
        explainCount++;
        if (!question.gradingInstructions?.trim())
          throw new BadGatewayException('Missing grading instructions');
      } else {
        const options = question.options ?? [];
        const correct = options.filter((option) => option.isCorrect);
        if (
          options.length !== 4 ||
          (question.type === QuestionType.MULTIPLE && correct.length < 2)
        )
          throw new BadGatewayException('Invalid AI choices');
      }
    }
    if (statements.size !== quiz.questions.length)
      throw new BadGatewayException('Duplicate AI question');
    if (
      type === GenerationType.MIXED &&
      statements.size > 1 &&
      (explainCount === 0 || explainCount === statements.size)
    )
      throw new BadGatewayException('Expected both QCM and explain');
  }

  async suggestGrade(
    user: AuthenticatedUser,
    quizId: string,
    attemptId: string,
    questionId: string,
  ) {
    const { question, answer } = await this.attempts.getAnswerToGrade(
      user.sub,
      user.role,
      quizId,
      attemptId,
      questionId,
    );
    const copy = {
      statement: question.statement,
      instructions: question.gradingInstructions,
      maximum: question.points,
      text: answer.text,
    };
    const data = await this.groq.ask(
      `Évalue cette réponse libre. Retourne uniquement un objet JSON avec score (nombre de 0 à maximum) et comment (retour pédagogique en français). Copie à évaluer : ${JSON.stringify(copy)}`,
    );
    const suggestion = plainToInstance(GradeAnswerDto, data);
    const errors = await validate(suggestion, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (
      errors.length ||
      !suggestion.comment?.trim() ||
      suggestion.score > question.points
    )
      throw new BadGatewayException('Invalid grade suggestion');
    // Le formateur doit encore confirmer la note via PATCH .../grade.
    return suggestion;
  }
}
