import { Matches, ValidateIf, IsString, MaxLength } from 'class-validator';

export class CreateClassDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateClassDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string;
}
