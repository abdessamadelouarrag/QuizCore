import { MaxLength, IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateQuizDto {
  @MaxLength(150)
  @IsNotEmpty()
  @IsString()
  title: string;

  @MaxLength(1000)
  @IsString()
  @IsOptional()
  description?: string;
}
