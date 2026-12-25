import { ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiPropertyOptional({ example: 'Quel décorateur définit une route GET ?' })
  statement?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(QuestionType)
  @ApiPropertyOptional({ enum: QuestionType })
  type?: QuestionType;

  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0.01)
  @ApiPropertyOptional({ example: 4 })
  points?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  @ApiPropertyOptional({
    type: [QuestionOptionDto],
    example: [
      { text: '@Get()', isCorrect: true },
      { text: '@Post()', isCorrect: false },
    ],
  })
  options?: QuestionOptionDto[];

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  @ApiPropertyOptional({})
  gradingInstructions?: string;
}
