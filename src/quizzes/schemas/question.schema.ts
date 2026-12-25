import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongoSchema } from 'mongoose';

export enum QuestionType {
  SINGLE = 'single',
  MULTIPLE = 'multiple',
  EXPLAIN = 'explain',
}

@Schema({ _id: true })
export class QuestionOption {
  _id: Types.ObjectId;

  @Prop({ required: true, trim: true })
  text: string;

  @Prop({ default: false })
  isCorrect: boolean;
}

export const QuestionOptionSchema =
  SchemaFactory.createForClass(QuestionOption);

@Schema({ timestamps: true })
export class Question {
  @Prop({
    type: MongoSchema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
    index: true,
  })
  quiz: Types.ObjectId;

  @Prop({ required: true, trim: true })
  statement: string;

  @Prop({ type: String, enum: QuestionType, required: true })
  type: QuestionType;

  @Prop({ required: true, min: 0.01 })
  points: number;

  @Prop({ type: [QuestionOptionSchema], default: [] })
  options: QuestionOption[];

  @Prop({ trim: true })
  gradingInstructions?: string;
}

export type QuestionDocument = HydratedDocument<Question>;
export const QuestionSchema = SchemaFactory.createForClass(Question);
