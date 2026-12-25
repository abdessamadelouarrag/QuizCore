import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { Role } from '../users/enums/role.enum.js';
import { GradeAnswerDto } from './dto/grade-answer.dto.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { Attempt, AttemptStatus } from './schemas/attempt.schema.js';
import { Question, QuestionType } from './schemas/question.schema.js';
import { Quiz } from './schemas/quiz.schema.js';
import { QuizStatus } from './enum/status.enum.js';

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name) private readonly attemptModel: Model<Attempt>,
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    private readonly classesService: ClassesService,
  ) {}

  async submit(
    studentId: string,
    role: string,
    quizId: string,
    dto: SubmitAttemptDto,
  ) {
    this.requireRole(role, Role.APPRENANT);
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel.findById(quizId).exec();
    if (!quiz || quiz.status !== QuizStatus.PUBLIE)
      throw new NotFoundException('Published quiz not found');
    await this.classesService.findOne(studentId, role, quiz.classroom);

    const questions = await this.questionModel
      .find({ quiz: quiz._id })
      .sort({ createdAt: 1, _id: 1 })
      .exec();
    if (questions.length === 0 || dto.answers.length !== questions.length) {
      throw new BadRequestException('Answer every question exactly once');
    }
    const submittedIds = dto.answers.map((answer) => answer.questionId);
    if (new Set(submittedIds).size !== submittedIds.length) {
      throw new BadRequestException(
        'Each question must be answered exactly once',
      );
    }

    let score = 0;
    let maximumScore = 0;
    let pending = false;
    const answers = questions.map((question) => {
      const submitted = dto.answers.find(
        (answer) => answer.questionId === question._id.toString(),
      );
      if (!submitted)
        throw new BadRequestException('Answer every question exactly once');
      maximumScore += question.points;
      if (question.type === QuestionType.EXPLAIN) {
        if (submitted.selectedOptionIds?.length || !submitted.text?.trim())
          throw new BadRequestException('Explain answer cannot be empty');
        pending = true;
        return { question: question._id, text: submitted.text.trim() };
      }

      if (submitted.text !== undefined)
        throw new BadRequestException('QCM expects option IDs only');
      const selected = submitted.selectedOptionIds ?? [];
      if (selected.length === 0 || new Set(selected).size !== selected.length) {
        throw new BadRequestException('Select valid options for every QCM');
      }
      if (question.type === QuestionType.SINGLE && selected.length !== 1) {
        throw new BadRequestException(
          'Single-choice questions accept one option',
        );
      }
      const options = question.options;
      const optionIds = new Set(options.map((option) => option._id.toString()));
      if (selected.some((id) => !optionIds.has(id)))
        throw new BadRequestException('Unknown QCM option');
      const correct = options
        .filter((option) => option.isCorrect)
        .map((option) => option._id.toString());
      const exact =
        selected.length === correct.length &&
        selected.every((id) => correct.includes(id));
      const earned = exact ? question.points : 0;
      score += earned;
      return {
        question: question._id,
        selectedOptionIds: selected,
        score: earned,
      };
    });

    try {
      return await this.attemptModel.create({
        quiz: quiz._id,
        student: studentId,
        status: pending ? AttemptStatus.PENDING : AttemptStatus.FINAL,
        answers,
        maximumScore,
        ...(pending
          ? {}
          : { totalScore: score, percentage: (score / maximumScore) * 100 }),
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Only one attempt is allowed per quiz');
      throw error;
    }
  }

  async listForQuiz(formateurId: string, role: string, quizId: string) {
    this.requireRole(role, Role.FORMATEUR);
    const quiz = await this.ownedQuiz(formateurId, quizId);
    return this.attemptModel
      .find({ quiz: quiz._id })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })
      .exec();
  }

  async getAnswerToGrade(
    formateurId: string,
    role: string,
    quizId: string,
    attemptId: string,
    questionId: string,
  ) {
    this.requireRole(role, Role.FORMATEUR);
    const quiz = await this.ownedQuiz(formateurId, quizId);
    if (!isValidObjectId(attemptId) || !isValidObjectId(questionId))
      throw new NotFoundException('Attempt or question not found');
    const attempt = await this.attemptModel
      .findOne({ _id: attemptId, quiz: quiz._id })
      .exec();
    if (!attempt) throw new NotFoundException('Attempt not found');
    const question = await this.questionModel
      .findOne({ _id: questionId, quiz: quiz._id })
      .exec();
    if (!question || question.type !== QuestionType.EXPLAIN)
      throw new NotFoundException('Explain question not found');
    const answer = attempt.answers.find(
      (item) => item.question.toString() === questionId,
    );
    if (!answer || typeof answer.text !== 'string')
      throw new NotFoundException('Submitted answer not found');
    if (answer.score !== undefined)
      throw new ConflictException('This answer was already graded');
    return { attempt, question, answer };
  }

  async grade(
    formateurId: string,
    role: string,
    quizId: string,
    attemptId: string,
    questionId: string,
    dto: GradeAnswerDto,
  ) {
    const { attempt, question, answer } = await this.getAnswerToGrade(
      formateurId,
      role,
      quizId,
      attemptId,
      questionId,
    );
    if (
      !Number.isFinite(dto.score) ||
      dto.score < 0 ||
      dto.score > question.points
    )
      throw new BadRequestException('Score outside the allowed range');
    answer.score = dto.score;
    answer.comment = dto.comment;
    if (attempt.answers.every((item) => item.score !== undefined)) {
      attempt.status = AttemptStatus.FINAL;
      attempt.totalScore = attempt.answers.reduce(
        (sum, item) => sum + (item.score ?? 0),
        0,
      );
      attempt.percentage = (attempt.totalScore / attempt.maximumScore) * 100;
    }
    try {
      await attempt.save();
    } catch (error) {
      if (error instanceof Error && error.name === 'VersionError')
        throw new ConflictException('Reload this attempt before grading');
      throw error;
    }
    return attempt;
  }

  async myResults(studentId: string, role: string) {
    this.requireRole(role, Role.APPRENANT);
    return this.attemptModel
      .find({
        student: studentId,
        status: AttemptStatus.FINAL,
      })
      .populate('quiz', 'title description')
      .sort({ createdAt: -1 })
      .exec();
  }

  private async ownedQuiz(formateurId: string, quizId: string) {
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel
      .findOne({ _id: quizId, formateur: formateurId })
      .exec();
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  private requireRole(actual: string, expected: Role) {
    if (actual !== expected)
      throw new ForbiddenException('Role is not allowed for this action');
  }
}
