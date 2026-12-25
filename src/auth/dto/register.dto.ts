import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsString, Matches, MinLength } from 'class-validator';
import { Role } from '../../users/enums/role.enum.js';
export class RegisterDto {
  @IsString()
  @Matches(/\S/)
  name: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email: string;

  @IsString()
  @Matches(/\S/)
  @MinLength(6)
  password: string;

  @IsEnum(Role)
  role: Role;
}
