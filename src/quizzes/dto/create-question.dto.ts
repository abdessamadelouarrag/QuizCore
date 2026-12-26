import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { QuestionType } from '../schemas/question.schema.js';

export class QuestionOptionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  text: string;

  @IsBoolean()
  isCorrect: boolean;
}

export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  statement: string;

  @IsEnum(QuestionType)
  type: QuestionType;

  @IsNumber()
  @Min(0.01)
  points: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  gradingInstructions?: string;
}
