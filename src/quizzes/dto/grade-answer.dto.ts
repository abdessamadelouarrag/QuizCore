import {
  IsNumber,
  ValidateIf,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class GradeAnswerDto {
  @IsNumber()
  @Min(0)
  score: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  comment?: string;
}
