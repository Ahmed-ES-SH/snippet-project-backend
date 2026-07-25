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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiCookieAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import type { Response } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from './auth.constants';
import { RegisterDto } from './dto/register.dto';
import { AuthGuard } from '@nestjs/passport';
import { Public } from './decorators/public.decorator';
import { ForgotPasswordDTO } from './dto/forgot-password.dto';
import { ResetPasswordDTO } from './dto/reset-password.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { OAuthLoginResult } from './interfaces/OAuth-login-result.interface';
import { Throttle } from '@nestjs/throttler';
import { randomUUID } from 'crypto';
import { CsrfGuard } from './guards/csrf.guard';

import type { AuthRequest } from './interfaces/auth-request.interface';
import { VerifyEmailDTO } from './dto/verify-email.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import {
  CsrfResponseDto,
  AuthResponseDto,
  MessageResponseDto,
  UserResponseDto,
} from '../common/dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate CSRF Token /////////////////////
  /////////////////////////////////////////////////////////////////
  @Get('csrf')
  @Public()
  @ApiOperation({
    summary: 'Generate CSRF token',
    description:
      'Generates a new CSRF token, sets it as a cookie, and returns it to the client for use in subsequent state-changing requests.',
  })
  @ApiResponse({
    status: 200,
    description: 'CSRF token generated successfully.',
    type: CsrfResponseDto,
  })
  getCsrfToken(@Res({ passthrough: true }) response: Response) {
    const token = randomUUID();

    response.cookie('csrf_token', token, {
      httpOnly: false,
      secure: process.env.COOKIE_SECURE !== 'false',
      sameSite: 'strict',
    });

    return {
      csrfToken: token,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Register User ///////////////////////////
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description:
      'Creates a new user account with the provided registration details. Protected by CSRF guard to prevent cross-site attacks.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 409,
    description: 'User with this email already exists.',
  })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// User Login //////////////////////////////
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Public()
  @Post('login')
  @ApiOperation({
    summary: 'User login',
    description:
      'Authenticates a user with credentials and sets access/refresh tokens as cookies. Rate limited to 5 attempts per minute.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful.',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials.',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many login attempts. Rate limit exceeded.',
  })
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { user, tokens } = await this.authService.login(
      loginDto,
      request.ip,
      request.headers['user-agent'],
    );

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Login successful.',
      user,
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Refresh Token ///////////////////////////
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Post('refresh')
  @ApiCookieAuth('refresh_token')
  @ApiOperation({
    summary: 'Refresh access token',
    description:
      'Issues new access and refresh tokens using the existing refresh token from the request cookie. Requires valid CSRF.',
  })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully.',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Token refreshed.',
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh token is missing or invalid.',
  })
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
  @UseGuards(CsrfGuard)
  @Post('logout')
  @ApiCookieAuth('refresh_token')
  @ApiOperation({
    summary: 'User logout',
    description:
      'Invalidates the refresh token and clears authentication cookies from the response. Requires valid CSRF token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Logout successful.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh token is missing.',
  })
  logout(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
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
  @Get('me')
  @ApiCookieAuth('access_token')
  @ApiOperation({
    summary: 'Get current user',
    description:
      'Returns the profile of the currently authenticated user. Requires valid JWT access token.',
  })
  @ApiResponse({
    status: 200,
    description: 'Current user profile.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized. Valid access token required.',
  })
  me(@CurrentUser() user: User) {
    const { password: _, tokenVersion: __, googleId: ___, githubId: ____, ...safeUser } = user as any;
    return safeUser;
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Forgot Password /////////////////////////
  /////////////////////////////////////////////////////////////////
  @Public()
  @Post('forgot-password')
  @ApiOperation({
    summary: 'Forgot password',
    description:
      'Sends a password reset email if an account exists with the provided email. Always returns success to prevent email enumeration attacks.',
  })
  @ApiBody({ type: ForgotPasswordDTO })
  @ApiResponse({
    status: 200,
    description: 'If an account exists, a password reset email has been sent.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDTO) {
    await this.authService.forgotPassword(dto);

    return {
      message: 'If an account exists, a password reset email has been sent.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Reset Password //////////////////////////
  /////////////////////////////////////////////////////////////////
  @UseGuards(CsrfGuard)
  @Public()
  @Post('reset-password')
  @ApiOperation({
    summary: 'Reset password',
    description:
      "Resets the user's password using the token received via the forgot-password email. Protected by CSRF guard.",
  })
  @ApiBody({ type: ResetPasswordDTO })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired token.',
  })
  async resetPassword(@Body() dto: ResetPasswordDTO) {
    await this.authService.resetPassword(dto);

    return {
      message: 'Password reset successfully.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Email ////////////////////////////
  /////////////////////////////////////////////////////////////////
  @Public()
  @Post('verify-email')
  @ApiOperation({
    summary: 'Verify email address',
    description:
      "Verifies the user's email address using the token sent to their email during registration.",
  })
  @ApiBody({ type: VerifyEmailDTO })
  @ApiResponse({
    status: 200,
    description: 'Email verified successfully.',
    type: MessageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid or expired token.',
  })
  verifyEmail(@Body() dto: VerifyEmailDTO) {
    return this.authService.verifyEmail(dto.token);
  }

  /////////////////////////////////////////////////////////////////
  //////////////// Resend Verification Email /////////////////////
  /////////////////////////////////////////////////////////////////
  @Public()
  @Post('resend-verification')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiOperation({
    summary: 'Resend verification email',
    description:
      'Resends the verification email for an unverified account. Always returns success to prevent email enumeration.',
  })
  @ApiBody({ type: ResendVerificationDto })
  @ApiResponse({
    status: 200,
    description: 'If an account exists and is unverified, a verification email has been sent.',
    type: MessageResponseDto,
  })
  async resendVerification(@Body() dto: ResendVerificationDto) {
    await this.authService.resendVerificationEmail(dto.email);

    return {
      message: 'If an account exists and is unverified, a verification email has been sent.',
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// GitHub OAuth Login //////////////////////
  /////////////////////////////////////////////////////////////////
  @Get('github')
  @Public()
  @UseGuards(AuthGuard('github'))
  @ApiOperation({
    summary: 'GitHub OAuth login',
    description:
      "Initiates the GitHub OAuth flow by redirecting the user to GitHub's authorization page. No body needed.",
  })
  @ApiResponse({
    status: 302,
    description: 'Redirect to GitHub authorization page.',
  })
  githubLogin(): void {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// GitHub OAuth Callback ///////////////////
  /////////////////////////////////////////////////////////////////
  @Get('github/callback')
  @Public()
  @UseGuards(AuthGuard('github'))
  @ApiOperation({
    summary: 'GitHub OAuth callback',
    description:
      'Handles the callback from GitHub after user authorization. Extracts user info and tokens, sets auth cookies, and returns the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'GitHub login successful.',
    type: AuthResponseDto,
  })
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
  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  @ApiOperation({
    summary: 'Google OAuth login',
    description:
      "Initiates the Google OAuth flow by redirecting the user to Google's authorization page. No body needed.",
  })
  @ApiResponse({
    status: 302,
    description: 'Redirect to Google authorization page.',
  })
  googleLogin(): void {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Google OAuth Callback ///////////////////
  /////////////////////////////////////////////////////////////////
  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  @ApiOperation({
    summary: 'Google OAuth callback',
    description:
      'Handles the callback from Google after user authorization. Extracts user info and tokens, sets auth cookies, and returns the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'Google login successful.',
    type: AuthResponseDto,
  })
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
