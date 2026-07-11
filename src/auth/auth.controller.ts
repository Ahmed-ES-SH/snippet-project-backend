import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  Get,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDTO } from './dto/login.dto';
import type { Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from './auth.constants';
import { RegisterDTO } from './dto/register.dto';
import { AuthGuard } from '@nestjs/passport';
import { Public } from './decorators/public.decorator';
import { ForgotPasswordDTO } from './dto/forgot-password.dto';
import { ResetPasswordDTO } from './dto/reset-password.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from 'src/user/entities/user.entity';
import { OAuthLoginResult } from './interfaces/OAuth-login-result.interface';
import { Throttle } from '@nestjs/throttler';
import { randomUUID } from 'crypto';
import { CsrfGuard } from './guards/csrf.guard';

import type { AuthRequest } from './interfaces/auth-request.interface';
import type { RefreshTokenResponse } from './interfaces/refresh-token-request.interface';
import { VerifyEmailDTO } from './dto/verify-email.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate CSRF Token /////////////////////
  /////////////////////////////////////////////////////////////////
  // Generates a new CSRF token, sets it as a cookie, and returns
  // it to the client for use in subsequent state-changing requests.
  /////////////////////////////////////////////////////////////////
  @Get('csrf')
  @Public()
  getCsrfToken(@Res({ passthrough: true }) response: Response) {
    const token = randomUUID();

    response.cookie('csrf_token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return {
      csrfToken: token,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Register User ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a new user account with the provided registration
  // details. Protected by CSRF guard to prevent cross-site attacks.
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDTO) {
    return this.authService.register(registerDto);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Login //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Authenticates a user with credentials and sets access/refresh
  // tokens as cookies. Rate limited to 5 attempts per minute.
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(
    @Body() loginDto: LoginDTO,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { user, tokens } = await this.authService.login(loginDto);

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Login successful.',
      user,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Refresh Token ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Issues new access and refresh tokens using the existing
  // refresh token from the request cookie. Requires valid CSRF.
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Post('refresh')
  async refresh(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing.');
    }

    const tokens = await this.authService.refreshToken(refreshToken);

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Token refreshed.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Logout /////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Invalidates the refresh token and clears authentication
  // cookies from the response. Requires valid CSRF token.
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Post('logout')
  logout(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: RefreshTokenResponse,
  ) {
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing.');
    }

    return this.authService.logout(response, refreshToken);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Get Current User ////////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns the profile of the currently authenticated user.
  // Requires valid JWT access token.
  /////////////////////////////////////////////////////////////////
  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Forgot Password /////////////////////////
  /////////////////////////////////////////////////////////////////
  // Sends a password reset email if an account exists with the
  // provided email. Always returns success to prevent email
  // enumeration attacks.
  /////////////////////////////////////////////////////////////////
  @Public()
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDTO) {
    await this.authService.forgotPassword(dto);

    return {
      message: 'If an account exists, a password reset email has been sent.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Reset Password //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Resets the user's password using the token received via
  // the forgot-password email. Protected by CSRF guard.
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Public()
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDTO) {
    await this.authService.resetPassword(dto);

    return {
      message: 'Password reset successfully.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Email ////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Verifies the user's email address using the token sent to
  // their email during registration.
  /////////////////////////////////////////////////////////////////
  @Public()
  @Post('verify-email')
  verifyEmail(@Body() dto: VerifyEmailDTO) {
    return this.authService.verifyEmail(dto.token);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// GitHub OAuth Login //////////////////////
  /////////////////////////////////////////////////////////////////
  // Initiates the GitHub OAuth flow by redirecting the user to
  // GitHub's authorization page. No body needed.
  /////////////////////////////////////////////////////////////////
  @Get('github')
  @Public()
  @UseGuards(AuthGuard('github'))
  githubLogin(): void {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// GitHub OAuth Callback ///////////////////
  /////////////////////////////////////////////////////////////////
  // Handles the callback from GitHub after user authorization.
  // Extracts user info and tokens, sets auth cookies, and
  // returns the authenticated user.
  /////////////////////////////////////////////////////////////////
  @Get('github/callback')
  @Public()
  @UseGuards(AuthGuard('github'))
  githubCallback(
    @Req()
    request: Request & {
      user: OAuthLoginResult;
    },
    @Res({ passthrough: true }) response: Response,
  ) {
    const { user, tokens } = request.user;

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Login successful.',
      user,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Google OAuth Login //////////////////////
  /////////////////////////////////////////////////////////////////
  // Initiates the Google OAuth flow by redirecting the user to
  // Google's authorization page. No body needed.
  /////////////////////////////////////////////////////////////////
  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin(): void {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Google OAuth Callback ///////////////////
  /////////////////////////////////////////////////////////////////
  // Handles the callback from Google after user authorization.
  // Extracts user info and tokens, sets auth cookies, and
  // returns the authenticated user.
  /////////////////////////////////////////////////////////////////
  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  googleCallback(
    @Req()
    request: Request & {
      user: OAuthLoginResult;
    },
    @Res({ passthrough: true }) response: Response,
  ) {
    const { user, tokens } = request.user;

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Login successful.',
      user,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Set Auth Cookies ////////////////////////
  /////////////////////////////////////////////////////////////////
  // Helper method that sets both access and refresh token cookies
  // on the response object with their respective configurations.
  /////////////////////////////////////////////////////////////////
  private setAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    response.cookie(
      ACCESS_TOKEN_COOKIE,
      accessToken,
      ACCESS_TOKEN_COOKIE_OPTIONS,
    );

    response.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      REFRESH_TOKEN_COOKIE_OPTIONS,
    );
  }
}
