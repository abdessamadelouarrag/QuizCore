import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Types, type Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { Classroom } from '../classes/schemas/class.schema.js';
import { Role } from '../users/enums/role.enum.js';
import { UsersService } from '../users/users.service.js';
import { Invitation, InvitationStatus } from './schemas/invitation.schema.js';
import { InvitationDecision } from './dto/respond-invitation.dto.js';

@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<Invitation>,
    @InjectModel(Classroom.name) private readonly classModel: Model<Classroom>,
    private readonly classesService: ClassesService,
    private readonly usersService: UsersService,
  ) {}

  async invite(
    formateurId: string,
    role: string,
    classId: string,
    email: string,
  ) {
    this.requireRole(role, Role.FORMATEUR);
    const classroom = await this.classesService.findOwned(formateurId, classId);
    const student = await this.usersService.findByEmail(
      email.trim().toLowerCase(),
    );
    if (!student || student.role !== Role.APPRENANT) {
      throw new NotFoundException('Apprenant account not found');
    }
    if (
      classroom.members.some(
        (member) => member.toString() === student._id.toString(),
      )
    ) {
      throw new ConflictException('Apprenant is already a class member');
    }
    const pending = await this.invitationModel
      .findOne({
        classroom: classroom._id,
        student: student._id,
        status: InvitationStatus.PENDING,
      })
      .exec();
    if (pending)
      throw new ConflictException('An invitation is already pending');
    try {
      return await this.invitationModel.create({
        classroom: classroom._id,
        student: student._id,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('An invitation is already pending');
      }
      throw error;
    }
  }

  async listForClass(formateurId: string, role: string, classId: string) {
    this.requireRole(role, Role.FORMATEUR);
    const classroom = await this.classesService.findOwned(formateurId, classId);
    return this.invitationModel
      .find({ classroom: classroom._id })
      .populate('student', 'name email')
      .sort({ createdAt: -1 })
      .exec();
  }

  async listMine(studentId: string, role: string) {
    this.requireRole(role, Role.APPRENANT);
    if (!isValidObjectId(studentId))
      throw new NotFoundException('Apprenant not found');
    return this.invitationModel
      .find({ student: new Types.ObjectId(studentId) })
      .populate('classroom', 'name description code formateur')
      .sort({ createdAt: -1 })
      .exec();
  }

  async respond(
    studentId: string,
    role: string,
    id: string,
    decision: InvitationDecision,
  ) {
    this.requireRole(role, Role.APPRENANT);
    if (!isValidObjectId(id))
      throw new NotFoundException('Invitation not found');
    const status =
      decision === InvitationDecision.ACCEPT
        ? InvitationStatus.ACCEPTED
        : InvitationStatus.DECLINED;
    const invitation = await this.invitationModel
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(id),
          student: new Types.ObjectId(studentId),
          status: InvitationStatus.PENDING,
        },
        { $set: { status } },
        { returnDocument: 'after' },
      )
      .exec();
    if (!invitation)
      throw new NotFoundException('Pending invitation not found');

    if (status === InvitationStatus.ACCEPTED) {
      await this.classModel
        .updateOne(
          {
            _id: invitation.classroom,
            members: { $ne: new Types.ObjectId(studentId) },
          },
          { $addToSet: { members: new Types.ObjectId(studentId) } },
        )
        .exec();
    }
    return invitation;
  }

  private requireRole(actual: string, expected: Role) {
    if (actual !== expected)
      throw new ForbiddenException('Role is not allowed for this action');
  }
}
