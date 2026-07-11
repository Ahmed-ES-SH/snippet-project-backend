import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// User Response DTO ///////////////////
//////////////////////////////////////////////////////////

export class UserResponseDto {
  @ApiProperty({
    description: 'User unique identifier (UUID)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  email: string;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'User role',
    enum: ['user', 'admin'],
    example: 'user',
  })
  role: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  avatar: string | null;

  @ApiProperty({
    description: 'Whether the user email is verified',
    example: true,
  })
  emailVerified: boolean;

  @ApiProperty({
    description: 'Whether the user account is active',
    example: true,
  })
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Timestamp when the email was verified',
    example: '2025-01-15T10:30:00.000Z',
  })
  emailVerifiedAt: Date | null;

  @ApiProperty({
    description: 'Timestamp when the user was created',
    example: '2025-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Timestamp when the user was last updated',
    example: '2025-01-15T10:30:00.000Z',
  })
  updatedAt: Date;
}
