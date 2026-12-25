import { ApiPropertyOptional } from '@nestjs/swagger';
import { Matches, ValidateIf, IsString, MaxLength } from 'class-validator';

export class UpdateQuizDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(150)
  @ApiPropertyOptional({ example: 'NestJS' })
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(1000)
  @ApiPropertyOptional({ example: 'Les bases' })
  description?: string;
}
