import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({ example: '@Get()' })
  text: string;

  @IsBoolean()
  @ApiProperty({})
  isCorrect: boolean;
}

export class CreateQuestionDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(2000)
  @ApiProperty({ example: 'Quel décorateur définit une route GET ?' })
  statement: string;

  @IsEnum(QuestionType)
  @ApiProperty({ enum: QuestionType })
  type: QuestionType;

  @IsNumber()
  @Min(0.01)
  @ApiProperty({ example: 4 })
  points: number;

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
