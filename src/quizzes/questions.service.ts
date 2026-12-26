import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { Role } from '../users/enums/role.enum.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { Question, QuestionType } from './schemas/question.schema.js';
import { Quiz } from './schemas/quiz.schema.js';
import { QuizStatus } from './enum/status.enum.js';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
  ) {}

  async create(
    userId: string,
    role: string,
    quizId: string,
    dto: CreateQuestionDto,
  ) {
    this.requireTeacher(role);
    const quiz = await this.findDraftOwned(userId, quizId);
    this.validateQuestion(dto);
    return this.questionModel.create({
      quiz: quiz._id,
      statement: dto.statement.trim(),
      type: dto.type,
      points: dto.points,
      options: dto.type === QuestionType.EXPLAIN ? [] : dto.options,
      gradingInstructions:
        dto.type === QuestionType.EXPLAIN ? dto.gradingInstructions : undefined,
    });
  }

  async list(userId: string, role: string, quizId: string) {
    this.requireTeacher(role);
    const quiz = await this.findOwnedQuiz(userId, quizId);
    return this.questionModel
      .find({ quiz: quiz._id })
      .sort({ createdAt: 1 })
      .exec();
  }

  async update(
    userId: string,
    role: string,
    quizId: string,
    questionId: string,
    dto: UpdateQuestionDto,
  ) {
    this.requireTeacher(role);
    const quiz = await this.findDraftOwned(userId, quizId);
    if (!isValidObjectId(questionId))
      throw new NotFoundException('Question not found');
    const existing = await this.questionModel
      .findOne({ _id: questionId, quiz: quiz._id })
      .exec();
    if (!existing) throw new NotFoundException('Question not found');
    const merged = {
      statement: dto.statement ?? existing.statement,
      type: dto.type ?? existing.type,
      points: dto.points ?? existing.points,
      options: dto.options ?? existing.options,
      gradingInstructions:
        dto.gradingInstructions ?? existing.gradingInstructions,
    };
    this.validateQuestion(merged);
    return this.questionModel
      .findByIdAndUpdate(questionId, merged, { new: true, runValidators: true })
      .exec();
  }

  async remove(
    userId: string,
    role: string,
    quizId: string,
    questionId: string,
  ) {
    this.requireTeacher(role);
    const quiz = await this.findDraftOwned(userId, quizId);
    const result = await this.questionModel
      .deleteOne({ _id: questionId, quiz: quiz._id })
      .exec();
    if (result.deletedCount === 0)
      throw new NotFoundException('Question not found');
    return { deleted: true };
  }

  private async findDraftOwned(userId: string, quizId: string) {
    const quiz = await this.findOwnedQuiz(userId, quizId);
    if (quiz.status !== QuizStatus.BROUILLON)
      throw new BadRequestException('Questions are frozen after publication');
    return quiz;
  }

  private async findOwnedQuiz(userId: string, quizId: string) {
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel
      .findOne({ _id: quizId, formateur: userId })
      .exec();
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  private validateQuestion(question: {
    type: QuestionType;
    options?: ReadonlyArray<{ text: string; isCorrect: boolean }>;
  }) {
    const options = question.options ?? [];
    if (question.type === QuestionType.EXPLAIN) {
      if (options.length > 0)
        throw new BadRequestException('Explain questions cannot have options');
      return;
    }
    if (options.length < 2)
      throw new BadRequestException('QCM requires at least two options');
    const labels = options.map((option) =>
      option.text.trim().toLocaleLowerCase(),
    );
    if (new Set(labels).size !== labels.length)
      throw new BadRequestException('QCM options must be distinct');
    const correctCount = options.filter((option) => option.isCorrect).length;
    if (correctCount === 0)
      throw new BadRequestException('QCM requires at least one correct option');
    if (question.type === QuestionType.SINGLE && correctCount !== 1) {
      throw new BadRequestException(
        'Single-choice QCM must have exactly one correct option',
      );
    }
  }

  private requireTeacher(role: string) {
    if (role !== Role.FORMATEUR)
      throw new ForbiddenException('Only formateurs can manage questions');
  }
}
