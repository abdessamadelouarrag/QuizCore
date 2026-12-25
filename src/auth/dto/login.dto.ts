import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @ApiProperty({ example: 'sara@example.com' })
  email: string;

  @IsString()
  @Matches(/\S/)
  @ApiProperty({ example: 'Demo-Sara-2026', format: 'password' })
  password: string;
}
