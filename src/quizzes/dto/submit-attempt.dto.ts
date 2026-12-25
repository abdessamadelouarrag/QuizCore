import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({})
  questionId: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @IsMongoId({ each: true })
  @ApiPropertyOptional({ type: [String] })
  selectedOptionIds?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @ApiPropertyOptional({ example: 'Le contrôleur reçoit la requête.' })
  text?: string;
}

export class SubmitAttemptDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SubmittedAnswerDto)
  @ApiProperty({ type: [SubmittedAnswerDto] })
  answers: SubmittedAnswerDto[];
}
