import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { UpdateDateColumn } from 'typeorm';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string | null;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  emailVerified?: boolean;

  @UpdateDateColumn()
  emailVerifiedAt?: Date;
}
