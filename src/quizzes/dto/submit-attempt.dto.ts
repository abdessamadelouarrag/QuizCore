import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsMongoId,
  Matches,
  ValidateIf,
  IsString,
  ValidateNested,
  IsObject,
} from 'class-validator';

export class SubmittedAnswerDto {
  @IsMongoId()
  questionId: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsMongoId({ each: true })
  selectedOptionIds?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  text?: string;
}

export class SubmitAttemptDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SubmittedAnswerDto)
  answers: SubmittedAnswerDto[];
}
