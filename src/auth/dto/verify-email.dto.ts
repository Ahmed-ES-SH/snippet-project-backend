import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Verify Email DTO ////////////////////
//////////////////////////////////////////////////////////

export class VerifyEmailDTO {
  @ApiProperty({
    description: 'Email verification token received via email',
    example: 'verifyToken123abc456',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  token: string;
}
