import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({ example: 3 })
  score: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  @ApiPropertyOptional({})
  comment?: string;
}
