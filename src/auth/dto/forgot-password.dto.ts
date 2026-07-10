import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDTO {
  @IsEmail()
  @MaxLength(255)
  email: string;
}
