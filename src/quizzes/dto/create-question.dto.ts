import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  Matches,
  IsNumber,
  ValidateIf,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { QuestionType } from '../schemas/question.schema.js';

export class QuestionOptionDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(300)
  text: string;

  @IsBoolean()
  isCorrect: boolean;
}

export class CreateQuestionDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  statement: string;

  @IsEnum(QuestionType)
  type: QuestionType;

  @IsNumber()
  @Min(0.01)
  points: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  gradingInstructions?: string;
}
