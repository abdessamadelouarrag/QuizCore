import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Matches, ValidateIf, IsString, MaxLength } from 'class-validator';

export class CreateClassDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  @ApiProperty({ example: 'Sara' })
  name: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  @ApiPropertyOptional({ example: 'Les bases' })
  description?: string;
}

export class UpdateClassDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  @ApiPropertyOptional({ example: 'Sara' })
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  @ApiPropertyOptional({ example: 'Les bases' })
  description?: string;
}
