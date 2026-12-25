import {
  Matches,
  IsString,
  IsInt,
  IsMongoId,
  ValidateIf,
  MaxLength,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { GenerationType } from '../enum/generation-type.enum.js';
export class GenerateQuizDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(250)
  theme: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsMongoId()
  classId?: string;

  @IsInt()
  @Max(20)
  @Min(1)
  numberOfQuestions: number;

  @IsEnum(GenerationType)
  type: GenerationType;
}
