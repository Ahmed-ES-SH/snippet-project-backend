import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Create User DTO /////////////////////
//////////////////////////////////////////////////////////

export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'securePassword123',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password: string | null;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
    maxLength: 100,
  })
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
    maxLength: 100,
  })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiPropertyOptional({
    description: 'Whether the user email is verified',
    example: false,
    default: false,
  })
  emailVerified?: boolean;

  @ApiPropertyOptional({
    description: 'Timestamp when the email was verified',
    example: '2025-01-15T10:30:00.000Z',
  })
  emailVerifiedAt?: Date;
}
