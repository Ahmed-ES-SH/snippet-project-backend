import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

///////////////////////////////////////////////////////////////////
////////////////////// Register DTO //////////////////////////////
///////////////////////////////////////////////////////////////////
// Data transfer object for user registration request validation.
// Contains first name, last name, email, password, and optional avatar.
///////////////////////////////////////////////////////////////////

export class RegisterDTO {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[\p{L}\s'-]+$/u, {
    message:
      'First name may only contain letters, spaces, apostrophes, and hyphens.',
  })
  firstName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[\p{L}\s'-]+$/u, {
    message:
      'Last name may only contain letters, spaces, apostrophes, and hyphens.',
  })
  lastName: string;

  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  avatar?: string;
}
