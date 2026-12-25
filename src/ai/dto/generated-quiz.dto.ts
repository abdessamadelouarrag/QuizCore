import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { CreateQuestionDto } from '../../quizzes/dto/create-question.dto.js';
import { CreateQuizDto } from '../../quizzes/dto/create-quiz.dto.js';

export class GeneratedQuizDto extends CreateQuizDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateQuestionDto)
  questions: CreateQuestionDto[];
}
