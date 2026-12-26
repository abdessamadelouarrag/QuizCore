import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { QuizStatus } from '../enum/status.enum.js';

export type QuizDocument = HydratedDocument<Quiz>;

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ type: Types.ObjectId, ref: 'Classroom', required: true })
  classroom: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  formateur: Types.ObjectId;

  @Prop({
    type: String,
    enum: QuizStatus,
    default: QuizStatus.BROUILLON,
    required: true,
  })
  status: QuizStatus;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);
