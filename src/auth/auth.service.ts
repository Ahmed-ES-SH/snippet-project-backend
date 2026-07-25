import { Injectable } from '@nestjs/common';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDTO } from './dto/forgot-password.dto';
import { ResetPasswordDTO } from './dto/reset-password.dto';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Service //////////////////////////////
///////////////////////////////////////////////////////////////////
// Thin wrapper service that delegates authentication operations
// to dedicated services.
///////////////////////////////////////////////////////////////////

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { LogoutService } from './services/logout.service';
import { TokenRefreshService } from './services/token-refresh.service';

import type { Response } from 'express';

@Injectable()
export class AuthService {
  constructor(
    private readonly loginService: LoginService,
    private readonly registerService: RegisterService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly logoutService: LogoutService,
    private readonly tokenRefreshService: TokenRefreshService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Register User ///////////////////////////
  /////////////////////////////////////////////////////////////////
  async register(registerDto: RegisterDto) {
    return this.registerService.register(registerDto);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Login //////////////////////////////
  /////////////////////////////////////////////////////////////////
  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    return this.loginService.login(loginDto, ipAddress, userAgent);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Forgot Password /////////////////////////
  /////////////////////////////////////////////////////////////////
  async forgotPassword(dto: ForgotPasswordDTO) {
    return this.passwordResetService.sendResetEmail(dto.email);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Reset Password //////////////////////////
  /////////////////////////////////////////////////////////////////
  async resetPassword(dto: ResetPasswordDTO) {
    return this.passwordResetService.resetPassword(dto.token, dto.newPassword);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Email ////////////////////////////
  /////////////////////////////////////////////////////////////////
  async verifyEmail(token: string) {
    return this.emailVerificationService.verifyEmail(token);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////// Resend Verification Email ///////////////////
  /////////////////////////////////////////////////////////////////
  async resendVerificationEmail(email: string) {
    return this.emailVerificationService.resendVerificationEmail(email);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Logout /////////////////////////////
  /////////////////////////////////////////////////////////////////
  async logout(response: Response, refreshToken: string) {
    return this.logoutService.logout(response, refreshToken);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Refresh Token ///////////////////////////
  /////////////////////////////////////////////////////////////////
  async refreshToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return this.tokenRefreshService.refreshToken(refreshToken);
  }
}
