import { IsEmail, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Forgot Password DTO /////////////////
//////////////////////////////////////////////////////////

export class ForgotPasswordDTO {
  @ApiProperty({
    description: 'Email address to send the password reset link',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
