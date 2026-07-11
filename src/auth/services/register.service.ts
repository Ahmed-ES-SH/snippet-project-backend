import * as bcrypt from 'bcrypt';
import { ConflictException, Injectable } from '@nestjs/common';
import { UserService } from '../../user/user.service';
import { RegisterDTO } from '../dto/register.dto';
import { EmailVerificationService } from './email-verification.service';

///////////////////////////////////////////////////////////////////
////////////////////// Register Service //////////////////////////
///////////////////////////////////////////////////////////////////
// Handles new user registration including email uniqueness check,
// password hashing, and sending verification email.
///////////////////////////////////////////////////////////////////

@Injectable()
export class RegisterService {
  constructor(
    private readonly userService: UserService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Register User ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates email uniqueness, hashes password, creates user,
  // and sends verification email.
  /////////////////////////////////////////////////////////////////
  async register(registerDto: RegisterDTO) {
    const { email, password, firstName, lastName, avatar } = registerDto;

    const existingUser = await this.userService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException({
        message: 'Registration failed.',
        error: 'Email is already registered.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await this.userService.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      avatar,
    });

    await this.emailVerificationService.sendVerificationEmail(user);

    return {
      message: 'Registration successful. Please verify your email.',
    };
  }
}
