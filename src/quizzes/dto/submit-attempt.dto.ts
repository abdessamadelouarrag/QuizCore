import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class SubmittedAnswerDto {
  @IsMongoId()
  questionId: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  selectedOptionIds?: string[];

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  text?: string;
}

export class SubmitAttemptDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SubmittedAnswerDto)
  answers: SubmittedAnswerDto[];
}
