import { MaxLength, Matches, IsString, ValidateIf } from 'class-validator';

export class CreateQuizDto {
  @MaxLength(150)
  @Matches(/\S/)
  @IsString()
  title: string;

  @MaxLength(1000)
  @IsString()
  @ValidateIf((_, value) => value !== undefined)
  description?: string;
}
