import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({ example: 'NestJS' })
  theme: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsMongoId()
  @ApiPropertyOptional({
    description:
      'Facultatif. Supprimez ce champ pour une prévisualisation sans sauvegarde.',
  })
  classId?: string;

  @IsInt()
  @Max(20)
  @Min(1)
  @ApiProperty({ example: 3, minimum: 1, maximum: 20 })
  numberOfQuestions: number;

  @IsEnum(GenerationType)
  @ApiProperty({ enum: GenerationType })
  type: GenerationType;
}
