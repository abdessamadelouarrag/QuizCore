import { Type } from 'class-transformer';
import {
  IsArray,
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
import { QuestionOptionDto } from './create-question.dto.js';

export class UpdateQuestionDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  statement?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(QuestionType)
  type?: QuestionType;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0.01)
  points?: number;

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
