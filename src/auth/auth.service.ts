import { Injectable, UnauthorizedException } from '@nestjs/common';

import { LoginDTO } from './dto/login.dto';
import { RegisterDTO } from './dto/register.dto';
import { ForgotPasswordDTO } from './dto/forgot-password.dto';
import { ResetPasswordDTO } from './dto/reset-password.dto';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Service //////////////////////////////
///////////////////////////////////////////////////////////////////
// Thin wrapper service that delegates authentication operations
// to dedicated services: LoginService, RegisterService,
// PasswordResetService, EmailVerificationService, and TokenService.
///////////////////////////////////////////////////////////////////

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { TokenService } from './services/token.service';
import { SessionService } from '../session/session.service';

import type { Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from './auth.constants';

@Injectable()
export class AuthService {
  constructor(
    private readonly loginService: LoginService,
    private readonly registerService: RegisterService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Register User ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Delegates user registration to RegisterService.
  /////////////////////////////////////////////////////////////////
  async register(registerDto: RegisterDTO) {
    return this.registerService.register(registerDto);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Login //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Delegates user authentication to LoginService.
  /////////////////////////////////////////////////////////////////
  async login(loginDto: LoginDTO, ipAddress?: string, userAgent?: string) {
    return this.loginService.login(loginDto, ipAddress, userAgent);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Forgot Password /////////////////////////
  /////////////////////////////////////////////////////////////////
  // Delegates password reset email sending to PasswordResetService.
  /////////////////////////////////////////////////////////////////
  async forgotPassword(dto: ForgotPasswordDTO) {
    return this.passwordResetService.sendResetEmail(dto.email);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Reset Password //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Delegates password reset to PasswordResetService.
  /////////////////////////////////////////////////////////////////
  async resetPassword(dto: ResetPasswordDTO) {
    return this.passwordResetService.resetPassword(dto.token, dto.newPassword);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Email ////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Delegates email verification to EmailVerificationService.
  /////////////////////////////////////////////////////////////////
  async verifyEmail(token: string) {
    return this.emailVerificationService.verifyEmail(token);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Logout /////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Clears auth cookies and deletes the session associated with
  // the provided refresh token.
  /////////////////////////////////////////////////////////////////
  async logout(response: Response, refreshToken: string) {
    response.clearCookie(ACCESS_TOKEN_COOKIE, ACCESS_TOKEN_COOKIE_OPTIONS);

    response.clearCookie(REFRESH_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE_OPTIONS);

    const session = await this.sessionService.findByRefreshToken(refreshToken);

    if (session) {
      await this.sessionService.delete(session.id);
    }

    return {
      message: 'Logout successful.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Refresh Token ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates the refresh token, deletes the old session, generates
  // new tokens, and creates a new session.
  /////////////////////////////////////////////////////////////////
  async refreshToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = this.tokenService.verifyRefreshToken(refreshToken);

    const session = await this.sessionService.findByRefreshToken(refreshToken);

    if (!session) {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    if (!session.user.isActive) {
      throw new UnauthorizedException('Account is disabled.');
    }

    // حذف الجلسة القديمة
    await this.sessionService.delete(session.id);

    // إنشاء Tokens جديدة
    const tokens = this.tokenService.generateTokens({
      sub: payload.sub,
      email: payload.email,
    });

    // إنشاء Session جديدة
    await this.sessionService.create({
      user: session.user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return tokens;
  }
}
