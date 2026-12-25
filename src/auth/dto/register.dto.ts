import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsString, Matches, MinLength } from 'class-validator';
import { Role } from '../../users/enums/role.enum.js';
export class RegisterDto {
  @IsString()
  @Matches(/\S/)
  @ApiProperty({ example: 'Sara' })
  name: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @ApiProperty({ example: 'sara@example.com' })
  email: string;

  @IsString()
  @Matches(/\S/)
  @MinLength(6)
  @ApiProperty({ example: 'Demo-Sara-2026', format: 'password' })
  password: string;

  @IsEnum(Role)
  @ApiProperty({ enum: Role })
  role: Role;
}
