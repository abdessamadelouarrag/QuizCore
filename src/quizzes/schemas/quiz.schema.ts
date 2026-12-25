import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { QuizStatus } from '../enum/status.enum.js';

export type QuizDocument = HydratedDocument<Quiz>;

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ type: String, ref: 'Classroom', required: true })
  classroom: string;

  @Prop({ type: String, ref: 'User', required: true })
  formateur: string;

  @Prop({
    type: String,
    enum: QuizStatus,
    default: QuizStatus.BROUILLON,
    required: true,
  })
  status: QuizStatus;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);
