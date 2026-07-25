import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

////////////////////////////////////////////////////////
////////////////// Resend Verification DTO /////////////
////////////////////////////////////////////////////////

export class ResendVerificationDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  @IsEmail()
  email: string;
}
