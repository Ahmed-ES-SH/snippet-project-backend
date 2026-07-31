import { ConflictException, Injectable } from '@nestjs/common';
import { UserService } from '../../user/user.service';
import { RegisterDto } from '../dto/register.dto';
import { EmailVerificationService } from './email-verification.service';

@Injectable()
export class RegisterService {
  constructor(
    private readonly userService: UserService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, firstName, lastName, avatar } = registerDto;

    const existingUser = await this.userService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Registration failed.',
        error: 'Email is already registered.',
        code: 'EMAIL_ALREADY_EXISTS',
      });
    }

    const user = await this.userService.create({
      email,
      password,
      firstName,
      lastName,
      avatar,
    });

    await this.emailVerificationService.sendVerificationEmail(user);

    return {
      statusCode: 201,
      message: 'Registration successful. Please verify your email.',
      code: 'REGISTRATION_SUCCESS',
    };
  }
}
