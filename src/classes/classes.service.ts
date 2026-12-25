import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { isValidObjectId, Types, type Model } from 'mongoose';
import { Classroom } from './schemas/class.schema.js';
import type { CreateClassDto, UpdateClassDto } from './dto/class.dto.js';
import { Role } from '../users/enums/role.enum.js';

@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Classroom.name)
    private readonly classModel: Model<Classroom>,
  ) {}

  async create(userId: string, role: string, dto: CreateClassDto) {
    this.requireTeacher(role);
    const code = randomBytes(4).toString('hex').toUpperCase();
    return this.classModel.create({
      name: dto.name,
      description: dto.description,
      code,
      formateur: userId,
    });
  }

  async findMine(userId: string, role: string) {
    if (role === Role.FORMATEUR) {
      return this.classModel.find({ formateur: userId }).exec();
    }
    if (role === Role.APPRENANT) {
      return this.classModel
        .find({ members: new Types.ObjectId(userId) })
        .select('-members')
        .exec();
    }
    throw new ForbiddenException('Unknown role');
  }

  async findOne(userId: string, role: string, id: string) {
    this.validateId(id);
    if (role !== Role.FORMATEUR && role !== Role.APPRENANT) {
      throw new ForbiddenException('Unknown role');
    }
    const filter =
      role === Role.FORMATEUR
        ? { _id: id, formateur: userId }
        : { _id: id, members: new Types.ObjectId(userId) };
    const query = this.classModel.findOne(filter);
    if (role === Role.FORMATEUR) query.populate('members', 'name email');
    else query.select('-members');
    const classroom = await query.exec();
    if (!classroom) throw new NotFoundException('Class not found');
    return classroom;
  }

  async update(userId: string, role: string, id: string, dto: UpdateClassDto) {
    this.requireTeacher(role);
    this.validateId(id);
    if (dto.name === undefined && dto.description === undefined)
      throw new BadRequestException('Provide at least one field');
    const classroom = await this.classModel
      .findOneAndUpdate({ _id: id, formateur: userId }, dto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .exec();
    if (!classroom) throw new NotFoundException('Class not found');
    return classroom;
  }

  async findOwned(userId: string, id: string) {
    this.validateId(id);
    const classroom = await this.classModel
      .findOne({ _id: id, formateur: userId })
      .exec();
    if (!classroom) throw new NotFoundException('Class not found');
    return classroom;
  }

  private requireTeacher(role: string) {
    if (role !== Role.FORMATEUR)
      throw new ForbiddenException('Only formateurs can manage classes');
  }

  private validateId(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('Class not found');
  }
}
