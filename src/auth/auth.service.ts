import { Injectable } from '@nestjs/common';

import { LoginDTO } from './dto/login.dto';
import { RegisterDTO } from './dto/register.dto';
import { ForgotPasswordDTO } from './dto/forgot-password.dto';
import { ResetPasswordDTO } from './dto/reset-password.dto';

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { TokenService } from './services/token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly loginService: LoginService,
    private readonly registerService: RegisterService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly tokenService: TokenService,
  ) {}

  async register(registerDto: RegisterDTO) {
    return this.registerService.register(registerDto);
  }

  async login(loginDto: LoginDTO) {
    return this.loginService.login(loginDto);
  }

  async forgotPassword(dto: ForgotPasswordDTO) {
    return this.passwordResetService.sendResetEmail(dto.email);
  }

  async resetPassword(dto: ResetPasswordDTO) {
    return this.passwordResetService.resetPassword(dto.token, dto.newPassword);
  }

  async verifyEmail(token: string) {
    return this.emailVerificationService.verifyEmail(token);
  }

  refreshToken(refreshToken: string) {
    const payload = this.tokenService.verifyRefreshToken(refreshToken);

    return this.tokenService.generateTokens({
      sub: payload.sub,
      email: payload.email,
    });
  }
}
