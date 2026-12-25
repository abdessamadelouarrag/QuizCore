import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MaxLength, Matches, IsString, ValidateIf } from 'class-validator';

export class CreateQuizDto {
  @MaxLength(150)
  @Matches(/\S/)
  @IsString()
  @ApiProperty({ example: 'NestJS' })
  title: string;

  @MaxLength(1000)
  @IsString()
  @ValidateIf((_, value) => value !== undefined)
  @ApiPropertyOptional({ example: 'Les bases' })
  description?: string;
}
