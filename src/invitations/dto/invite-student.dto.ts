import { IsEmail } from 'class-validator';

export class InviteStudentDto {
  @IsEmail()
  email: string;
}
