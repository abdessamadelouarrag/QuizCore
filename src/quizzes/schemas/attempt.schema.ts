import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongoSchema } from 'mongoose';

export enum AttemptStatus {
  PENDING = 'pending_grading',
  FINAL = 'final',
}

@Schema({ _id: false })
export class AttemptAnswer {
  @Prop({ type: MongoSchema.Types.ObjectId, ref: 'Question', required: true })
  question: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId }], default: [] })
  selectedOptionIds: Types.ObjectId[];

  @Prop({ trim: true })
  text?: string;

  @Prop({ min: 0 })
  score?: number;

  @Prop({ trim: true })
  comment?: string;
}

export const AttemptAnswerSchema = SchemaFactory.createForClass(AttemptAnswer);

@Schema({ timestamps: true, optimisticConcurrency: true })
export class Attempt {
  @Prop({
    type: MongoSchema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
    index: true,
  })
  quiz: Types.ObjectId;

  @Prop({ type: String, ref: 'User', required: true, index: true })
  student: string;

  @Prop({
    type: String,
    enum: AttemptStatus,
    default: AttemptStatus.PENDING,
    required: true,
  })
  status: AttemptStatus;

  @Prop({ type: [AttemptAnswerSchema], default: [] })
  answers: AttemptAnswer[];

  @Prop({ min: 0 })
  totalScore?: number;

  @Prop({ min: 0, required: true })
  maximumScore: number;

  @Prop({ min: 0, max: 100 })
  percentage?: number;
}

export type AttemptDocument = HydratedDocument<Attempt>;
export const AttemptSchema = SchemaFactory.createForClass(Attempt);
AttemptSchema.index({ quiz: 1, student: 1 }, { unique: true });
