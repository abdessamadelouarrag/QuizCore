import { validateQuestion } from './validate-question.js';
import type { CreateQuestionDto } from './dto/create-question.dto.js';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { Role } from '../users/enums/role.enum.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { Quiz } from './schemas/quiz.schema.js';
import { Question } from './schemas/question.schema.js';
import { QuizStatus } from './enum/status.enum.js';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    private readonly classesService: ClassesService,
  ) {}

  async create(
    formateurId: string,
    role: string,
    classId: string,
    dto: CreateQuizDto,
  ) {
    this.requireTeacher(role);
    await this.classesService.findOwned(formateurId, classId);
    return this.quizModel.create({
      title: dto.title,
      description: dto.description,
      classroom: classId,
      formateur: formateurId,
      status: QuizStatus.BROUILLON,
    });
  }

  async createDraftWithQuestions(
    userId: string,
    role: string,
    classId: string,
    quiz: CreateQuizDto,
    questions: CreateQuestionDto[],
  ) {
    questions.forEach(validateQuestion);
    const draft = await this.create(userId, role, classId, quiz);
    try {
      const saved = await this.questionModel.insertMany(
        questions.map((question) => ({
          statement: question.statement,
          type: question.type,
          points: question.points,
          options: question.options,
          gradingInstructions: question.gradingInstructions,
          quiz: draft._id,
        })),
      );
      return Object.assign(draft.toObject(), { questions: saved });
    } catch (error) {
      // MongoDB local peut fonctionner sans transactions.
      await this.questionModel.deleteMany({ quiz: draft._id });
      await this.quizModel.deleteOne({
        _id: draft._id,
        status: QuizStatus.BROUILLON,
      });
      throw error;
    }
  }

  async listForClass(userId: string, role: string, classId: string) {
    if (role === Role.FORMATEUR) {
      await this.classesService.findOwned(userId, classId);
      return this.quizModel
        .find({ classroom: classId, formateur: userId })
        .sort({ createdAt: -1 })
        .exec();
    }
    if (role !== Role.APPRENANT)
      throw new ForbiddenException('Role is not allowed');
    await this.classesService.findOne(userId, role, classId);
    return this.quizModel
      .find({ classroom: classId, status: QuizStatus.PUBLIE })
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(
    formateurId: string,
    role: string,
    quizId: string,
    dto: UpdateQuizDto,
  ) {
    this.requireTeacher(role);
    const quiz = await this.findOwned(formateurId, quizId);
    this.requireDraft(quiz);
    if (dto.title === undefined && dto.description === undefined)
      throw new BadRequestException('Provide at least one field');
    const updates: UpdateQuizDto = {};
    if (dto.title !== undefined) updates.title = dto.title;
    if (dto.description !== undefined) updates.description = dto.description;
    const updated = await this.quizModel
      .findByIdAndUpdate(
        quizId,
        { $set: updates },
        { returnDocument: 'after', runValidators: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Quiz not found');
    return updated;
  }

  async publish(formateurId: string, role: string, quizId: string) {
    this.requireTeacher(role);
    const quiz = await this.findOwned(formateurId, quizId);
    this.requireDraft(quiz);
    const questions = await this.questionModel.find({ quiz: quiz._id }).exec();
    if (questions.length === 0)
      throw new BadRequestException(
        'Add at least one valid question before publishing',
      );
    questions.forEach(validateQuestion);
    return this.quizModel
      .findByIdAndUpdate(
        quizId,
        { status: QuizStatus.PUBLIE },
        { returnDocument: 'after' },
      )
      .exec();
  }

  async close(formateurId: string, role: string, quizId: string) {
    this.requireTeacher(role);
    const quiz = await this.findOwned(formateurId, quizId);
    if (quiz.status !== QuizStatus.PUBLIE)
      throw new BadRequestException('Only a published quiz can be closed');
    return this.quizModel
      .findByIdAndUpdate(
        quizId,
        { status: QuizStatus.CLOTURE },
        { returnDocument: 'after' },
      )
      .exec();
  }

  async findOwned(formateurId: string, quizId: string) {
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel
      .findOne({ _id: quizId, formateur: formateurId })
      .exec();
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  async getForUser(userId: string, role: string, quizId: string) {
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel.findById(quizId).exec();
    if (!quiz) throw new NotFoundException('Quiz not found');
    let isOwner = false;
    if (role === Role.FORMATEUR) {
      isOwner = quiz.formateur === userId;
      if (!isOwner) throw new NotFoundException('Quiz not found');
    } else if (role === Role.APPRENANT) {
      if (quiz.status !== QuizStatus.PUBLIE)
        throw new NotFoundException('Quiz not found');
      await this.classesService.findOne(userId, role, quiz.classroom);
    } else {
      throw new ForbiddenException('Role is not allowed');
    }
    const questions = await this.questionModel
      .find({ quiz: quiz._id })
      .sort({ createdAt: 1, _id: 1 })
      .lean()
      .exec();
    const questionViews = isOwner
      ? questions
      : questions.map((question) => ({
          _id: question._id,
          quiz: question.quiz,
          statement: question.statement,
          type: question.type,
          points: question.points,
          options: question.options.map((option) => ({
            _id: option._id,
            text: option.text,
          })),
        }));
    return Object.assign(quiz.toObject(), { questions: questionViews });
  }

  private requireTeacher(role: string) {
    if (role !== Role.FORMATEUR)
      throw new ForbiddenException('Only formateurs can manage quizzes');
  }

  private requireDraft(quiz: Quiz) {
    if (quiz.status !== QuizStatus.BROUILLON)
      throw new BadRequestException('Published quiz content is frozen');
  }
}
