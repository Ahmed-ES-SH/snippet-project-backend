import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Login DTO ///////////////////////////
//////////////////////////////////////////////////////////

export class LoginDTO {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'password123',
    minLength: 3,
  })
  @IsNotEmpty()
  @MinLength(3)
  password: string;

  @ApiProperty({
    description: 'Persist login session',
    example: true,
  })
  @IsNotEmpty()
  persist: boolean;
}
