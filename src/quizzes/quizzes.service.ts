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
import { QuizStatus } from './enum/status.enum.js';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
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

  async listForClass(userId: string, role: string, classId: string) {
    this.requireTeacher(role);
    await this.classesService.findOwned(userId, classId);
    return this.quizModel.find({ classroom: classId, formateur: userId }).sort({ createdAt: -1 }).exec();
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
    if (Object.keys(dto).length === 0)
      throw new BadRequestException('Provide at least one field');
    const updates: UpdateQuizDto = {};
    if (dto.title !== undefined) updates.title = dto.title;
    if (dto.description !== undefined) updates.description = dto.description;
    const updated = await this.quizModel
      .findByIdAndUpdate(
        quizId,
        { $set: updates },
        { new: true, runValidators: true },
      )
      .exec();
    if (!updated) throw new NotFoundException('Quiz not found');
    return updated;
  }

  async findOwned(formateurId: string, quizId: string) {
    if (!isValidObjectId(quizId)) throw new NotFoundException('Quiz not found');
    const quiz = await this.quizModel
      .findOne({ _id: quizId, formateur: formateurId })
      .exec();
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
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
