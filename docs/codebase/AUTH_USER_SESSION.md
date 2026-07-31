# Auth, User & Session Modules

This document contains all code for the Auth, User, and Session modules which are closely related for authentication and user management.

---

## Table of Contents

- [Auth Module](#auth-module)
  - [auth.constants.ts](#authconstantsts)
  - [auth.module.ts](#authmodulets)
  - [auth.service.ts](#authservicets)
  - [auth.controller.ts](#authcontrollerts)
  - [auth.service.spec.ts](#authservicespects)
  - [auth.controller.spec.ts](#authcontrollerspects)
  - [decorators/current-user.decorator.ts](#decoratorscurrent-user-decoratorts)
  - [decorators/public.decorator.ts](#decoratorspublic-decoratorts)
  - [decorators/roles.decorator.ts](#decoratorsroles-decoratorts)
  - [dto/login.dto.ts](#dtologindtots)
  - [dto/register.dto.ts](#dtoregisterdtots)
  - [dto/forgot-password.dto.ts](#dtoforgot-passworddtots)
  - [dto/reset-password.dto.ts](#dtoreset-passworddtots)
  - [dto/verify-email.dto.ts](#dtoverify-emaildtots)
  - [dto/resend-verification.dto.ts](#dtoresend-verificationdtots)
  - [guards/csrf.guard.ts](#guardscsrf-guardts)
  - [guards/jwt-auth.guard.ts](#guardsjwt-auth-guardts)
  - [guards/roles.guard.ts](#guardsroles-guardts)
  - [interfaces/auth-request.interface.ts](#interfacesauth-request-interfacets)
  - [interfaces/authenticated-request.interface.ts](#interfacesauthenticated-request-interfacets)
  - [interfaces/OAuth-login-result.interface.ts](#interfacesoauth-login-result-interfacets)
  - [services/token.service.ts](#servicestoken-servicets)
  - [services/login.service.ts](#serviceslogin-servicets)
  - [services/register.service.ts](#servicesregister-servicets)
  - [services/logout.service.ts](#serviceslogout-servicets)
  - [services/oauth.service.ts](#servicesoauth-servicets)
  - [services/password-reset.service.ts](#servicespassword-reset-servicets)
  - [services/email-verification.service.ts](#servicesemail-verification-servicets)
  - [services/token-refresh.service.ts](#servicestoken-refresh-servicets)
  - [strategies/jwt.strategy.ts](#strategiesjwt-strategyts)
  - [strategies/jwt-refresh.strategy.ts](#strategiesjwt-refresh-strategyts)
  - [strategies/github.strategy.ts](#strategiesgithub-strategyts)
  - [strategies/google.strategy.ts](#strategiesgoogle-strategyts)
- [User Module](#user-module)
  - [user.module.ts](#usermodulets)
  - [user.service.ts](#userservicets)
  - [user.controller.ts](#usercontrollerts)
  - [user.service.spec.ts](#userservicespects)
  - [user.controller.spec.ts](#usercontrollerspects)
  - [entities/user.entity.ts](#entitiesuser-entityts)
  - [enums/UserRole.enum.ts](#enumsuserroleenumts)
  - [dto/create-user.dto.ts](#dtocreate-userdtots)
  - [dto/update-user.dto.ts](#dtoupdate-userdtots)
  - [dto/filter-users.dto.ts](#dtofilter-usersdtots)
  - [interfaces/users-response.interface.ts](#interfacesusers-response-interfacets)
  - [services/findAllUsers.service.ts](#servicesfindallusers-servicets)
- [Session Module](#session-module)
  - [session.module.ts](#sessionmodulets)
  - [session.service.ts](#sessionservicets)
  - [session.service.spec.ts](#sessionservicespects)
  - [entities/session.entity.ts](#entitiessession-entityts)

---

# Auth Module

---

## `auth.constants.ts`

```typescript
import { CookieOptions } from 'express';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Constants ////////////////////////////
///////////////////////////////////////////////////////////////////
// Cookie names and configuration options for authentication tokens.
// Access tokens expire after 15 minutes, refresh tokens after 7 days.
///////////////////////////////////////////////////////////////////

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

const COOKIE_SECURE = process.env.COOKIE_SECURE !== 'false';

export const ACCESS_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: COOKIE_SECURE,
  sameSite: 'strict',
  path: '/',
  maxAge: 15 * 60 * 1000,
};

export const REFRESH_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: COOKIE_SECURE,
  sameSite: 'strict',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
```

---

## `auth.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Module ///////////////////////////////
///////////////////////////////////////////////////////////////////
// Central authentication module that handles user registration,
// login, logout, token refresh, OAuth, and password reset.
// Exports AuthService and TokenService for use in other modules.
///////////////////////////////////////////////////////////////////
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JWT_MODULE_CONFIG } from 'config/jwt-auth.config';
import { SessionModule } from '../session/session.module';
import { UserModule } from '../user/user.module';
import { MailModule } from '../mail/mail.module';
import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { TokenService } from './services/token.service';
import { EmailVerificationService } from './services/email-verification.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { GithubStrategy } from './strategies/github.strategy';
import { PasswordResetService } from './services/password-reset.service';
import { OAuthService } from './services/oauth.service';
import { LogoutService } from './services/logout.service';
import { TokenRefreshService } from './services/token-refresh.service';
import { RolesGuard } from './guards/roles.guard';
import { CsrfGuard } from './guards/csrf.guard';

@Module({
  imports: [
    JwtModule.registerAsync(JWT_MODULE_CONFIG),
    UserModule,
    PassportModule,
    SessionModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginService,
    RegisterService,
    TokenService,
    EmailVerificationService,
    PasswordResetService,
    OAuthService,
    LogoutService,
    TokenRefreshService,

    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    GithubStrategy,

    CsrfGuard,

    RolesGuard,
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
```

---

## `auth.service.ts`

```typescript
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
```

---

## `auth.controller.ts`

```typescript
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
```

---

## `auth.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from './auth.service';

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { LogoutService } from './services/logout.service';
import { TokenRefreshService } from './services/token-refresh.service';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Service Spec /////////////////////////
///////////////////////////////////////////////////////////////////

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: LoginService,
          useValue: {
            login: jest.fn(),
          },
        },
        {
          provide: RegisterService,
          useValue: {
            register: jest.fn(),
          },
        },
        {
          provide: PasswordResetService,
          useValue: {
            sendResetEmail: jest.fn(),
            resetPassword: jest.fn(),
          },
        },
        {
          provide: EmailVerificationService,
          useValue: {
            verifyEmail: jest.fn(),
            resendVerificationEmail: jest.fn(),
          },
        },
        {
          provide: LogoutService,
          useValue: {
            logout: jest.fn(),
          },
        },
        {
          provide: TokenRefreshService,
          useValue: {
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

---

## `auth.controller.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Controller Spec //////////////////////
///////////////////////////////////////////////////////////////////
// Unit tests for AuthController. Verifies controller initialization
// and mocked AuthService integration.
///////////////////////////////////////////////////////////////////

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            register: jest.fn(),
            login: jest.fn(),
            forgotPassword: jest.fn(),
            resetPassword: jest.fn(),
            verifyEmail: jest.fn(),
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
```

---

## `decorators/current-user.decorator.ts`

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Current User Decorator ////////////////////
///////////////////////////////////////////////////////////////////
// Parameter decorator that extracts the authenticated user from
// the request object. Optionally returns a specific user property.
///////////////////////////////////////////////////////////////////

export const CurrentUser = createParamDecorator(
  (property: keyof User | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;

    return property ? user?.[property] : user;
  },
);
```

---

## `decorators/public.decorator.ts`

```typescript
import { SetMetadata } from '@nestjs/common';

///////////////////////////////////////////////////////////////////
////////////////////// Public Decorator //////////////////////////
///////////////////////////////////////////////////////////////////
// Marks a route as public, bypassing JWT authentication.
// Used with JwtAuthGuard to allow unauthenticated access.
///////////////////////////////////////////////////////////////////

export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

---

## `decorators/roles.decorator.ts`

```typescript
import { SetMetadata } from '@nestjs/common';
import { UserRoleEnum } from '../../user/enums/UserRole.enum';

///////////////////////////////////////////////////////////////////
////////////////////// Roles Decorator ///////////////////////////
///////////////////////////////////////////////////////////////////
// Sets metadata for role-based access control. Used with RolesGuard
// to restrict routes to users with specific roles.
///////////////////////////////////////////////////////////////////

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRoleEnum[]) =>
  SetMetadata(ROLES_KEY, roles);
```

---

## `dto/login.dto.ts`

```typescript
import { IsEmail, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'password123',
  })
  @IsNotEmpty()
  password: string;
}
```

---

## `dto/register.dto.ts`

```typescript
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Register DTO ////////////////////////
//////////////////////////////////////////////////////////

export class RegisterDto {
  @ApiProperty({
    description: 'User first name',
    example: 'John',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[\\p{L}\\s'-]+$/u, {
    message:
      'First name may only contain letters, spaces, apostrophes, and hyphens.',
  })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[\\p{L}\\s'-]+$/u, {
    message:
      'Last name may only contain letters, spaces, apostrophes, and hyphens.',
  })
  lastName: string;

  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'securePassword123',
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  avatar?: string;
}
```

---

## `dto/forgot-password.dto.ts`

```typescript
import { IsEmail, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Forgot Password DTO /////////////////
//////////////////////////////////////////////////////////

export class ForgotPasswordDTO {
  @ApiProperty({
    description: 'Email address to send the password reset link',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
```

---

## `dto/reset-password.dto.ts`

```typescript
import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Reset Password DTO //////////////////
//////////////////////////////////////////////////////////

export class ResetPasswordDTO {
  @ApiProperty({
    description: 'Password reset token received via email',
    example: 'abc123def456ghi789',
  })
  @IsString()
  token: string;

  @ApiProperty({
    description: 'New password',
    example: 'newSecurePassword123',
    minLength: 8,
    maxLength: 128,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}
```

---

## `dto/verify-email.dto.ts`

```typescript
import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Verify Email DTO ////////////////////
//////////////////////////////////////////////////////////

export class VerifyEmailDTO {
  @ApiProperty({
    description: 'Email verification token received via email',
    example: 'verifyToken123abc456',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  token: string;
}
```

---

## `dto/resend-verification.dto.ts`

```typescript
import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

////////////////////////////////////////////////////////
////////////////// Resend Verification DTO /////////////
////////////////////////////////////////////////////////

export class ResendVerificationDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
  })
  @IsEmail()
  email: string;
}
```

---

## `guards/csrf.guard.ts`

```typescript
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';

///////////////////////////////////////////////////////////////////
////////////////////// CSRF Guard ////////////////////////////////
///////////////////////////////////////////////////////////////////
// Guard that validates CSRF tokens by comparing the token from
// the cookie with the token from the request header.
///////////////////////////////////////////////////////////////////

export interface CsrfRequest extends Request {
  cookies: { csrf_token?: string };
}

@Injectable()
export class CsrfGuard implements CanActivate {
  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate CSRF Token /////////////////////
  /////////////////////////////////////////////////////////////////
  // Compares csrf_token cookie with x-csrf-token header using
  // timing-safe comparison. Throws ForbiddenException if tokens
  // don't match or are missing.
  /////////////////////////////////////////////////////////////////
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<CsrfRequest>();

    const cookieToken = request.cookies?.csrf_token;
    const headerToken = request.headers['x-csrf-token'];

    if (
      !cookieToken ||
      typeof headerToken !== 'string' ||
      cookieToken.length !== headerToken.length ||
      !timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
    ) {
      throw new ForbiddenException('Invalid CSRF token.');
    }

    return true;
  }
}
```

---

## `guards/jwt-auth.guard.ts`

```typescript
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

///////////////////////////////////////////////////////////////////
////////////////////// JWT Auth Guard ////////////////////////////
///////////////////////////////////////////////////////////////////
// Guard that validates JWT access tokens from cookies.
// Skips validation for routes marked with @Public() decorator.
///////////////////////////////////////////////////////////////////

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Check Authentication ////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns true for public routes, otherwise delegates to JWT
  // validation from passport.
  /////////////////////////////////////////////////////////////////
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }
}
```

---

## `guards/roles.guard.ts`

```typescript
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ROLES_KEY } from '../decorators/roles.decorator';

///////////////////////////////////////////////////////////////////
////////////////////// Roles Guard ///////////////////////////////
///////////////////////////////////////////////////////////////////
// Guard that checks if the authenticated user has the required
// roles. Used with @Roles() decorator for role-based access.
///////////////////////////////////////////////////////////////////

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Check User Roles ////////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns true if no roles are required or user has required role.
  // Returns false if user is missing or lacks required role.
  /////////////////////////////////////////////////////////////////
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: { role?: string } }>();

    const user = request.user;

    if (!user) {
      return false;
    }

    return requiredRoles.includes(user.role ?? '');
  }
}
```

---

## `interfaces/auth-request.interface.ts`

```typescript
import { Request } from 'express';
import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Request Interface ////////////////////
///////////////////////////////////////////////////////////////////
// Extends Express Request with authenticated user and auth cookies.
// Used in controllers that require access to both user and tokens.
///////////////////////////////////////////////////////////////////

export interface AuthRequest extends Request {
  user: User;
  cookies: {
    access_token?: string;
    refresh_token?: string;
  };
}
```

---

## `interfaces/authenticated-request.interface.ts`

```typescript
import { Request } from 'express';

import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Authenticated Request Interface ///////////
///////////////////////////////////////////////////////////////////
// Extends Express Request with the authenticated user object.
// Used in decorators and guards that need user access.
///////////////////////////////////////////////////////////////////

export interface AuthenticatedRequest extends Request {
  user: User;
}
```

---

## `interfaces/OAuth-login-result.interface.ts`

```typescript
import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// OAuth Login Result Interface //////////////
///////////////////////////////////////////////////////////////////
// Represents the result of an OAuth login attempt containing
// the authenticated user and generated JWT tokens.
///////////////////////////////////////////////////////////////////

export interface OAuthLoginResult {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}
```

---

## `services/token.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

///////////////////////////////////////////////////////////////////
////////////////////// Token Service /////////////////////////////
///////////////////////////////////////////////////////////////////
// Centralized JWT token management for access, refresh, email
// verification, and password reset tokens.
///////////////////////////////////////////////////////////////////

export interface JwtPayload {
  sub: string;
  email: string;
  tokenVersion?: number;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate Access Token ///////////////////
  /////////////////////////////////////////////////////////////////
  // Signs and returns a short-lived JWT access token.
  /////////////////////////////////////////////////////////////////
  generateAccessToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.configService.getOrThrow<number>('JWT_EXPIRES_IN'),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate Refresh Token //////////////////
  /////////////////////////////////////////////////////////////////
  // Signs and returns a long-lived JWT refresh token.
  /////////////////////////////////////////////////////////////////
  generateRefreshToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.getOrThrow<number>(
        'REFRESH_TOKEN_EXPIRES_IN',
      ),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate Token Pair /////////////////////
  /////////////////////////////////////////////////////////////////
  // Generates both access and refresh tokens for a payload.
  /////////////////////////////////////////////////////////////////
  generateTokens(payload: JwtPayload): Tokens {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
    };
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Access Token /////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates and decodes an access token using JWT_SECRET.
  /////////////////////////////////////////////////////////////////
  verifyAccessToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Refresh Token ////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates and decodes a refresh token using JWT_REFRESH_SECRET.
  /////////////////////////////////////////////////////////////////
  verifyRefreshToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Decode Token ////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Decodes a JWT token without verification. Returns null if invalid.
  /////////////////////////////////////////////////////////////////
  decodeToken(token: string): JwtPayload | null {
    return this.jwtService.decode(token);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate Email Verification Token ////////
  /////////////////////////////////////////////////////////////////
  // Signs and returns a token for email verification purposes.
  /////////////////////////////////////////////////////////////////
  generateEmailVerificationToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>(
        'JWT_EMAIL_VERIFICATION_SECRET',
      ),
      expiresIn: this.configService.getOrThrow<number>(
        'JWT_EMAIL_VERIFICATION_EXPIRES_IN',
      ),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Email Verification Token //////////
  /////////////////////////////////////////////////////////////////
  // Validates an email verification token using its dedicated secret.
  /////////////////////////////////////////////////////////////////
  verifyEmailVerificationToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>(
        'JWT_EMAIL_VERIFICATION_SECRET',
      ),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Generate Password Reset Token ////////////
  /////////////////////////////////////////////////////////////////
  // Signs and returns a token for password reset purposes.
  /////////////////////////////////////////////////////////////////
  generatePasswordResetToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>(
        'JWT_PASSWORD_RESET_SECRET',
      ),
      expiresIn: this.configService.getOrThrow<number>(
        'JWT_PASSWORD_RESET_EXPIRES_IN',
      ),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Verify Password Reset Token //////////////
  /////////////////////////////////////////////////////////////////
  // Validates a password reset token using its dedicated secret.
  /////////////////////////////////////////////////////////////////
  verifyPasswordResetToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>(
        'JWT_PASSWORD_RESET_SECRET',
      ),
    });
  }
}
```

---

## `services/login.service.ts`

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginDto } from '../dto/login.dto';
import { UserService } from '../../user/user.service';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

////////////////////////////////////////////////////////
//////////////////// Login Service /////////////////////
////////////////////////////////////////////////////////
// Handles password-based user authentication. Validates
// credentials, checks account status, generates tokens,
// and creates a session with a 10-session cap.
////////////////////////////////////////////////////////

@Injectable()
export class LoginService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Login User ///////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Authenticates a user by email and password. Validates that
  // the account is active and the email is verified. Returns
  // the user (without password) and a token pair.
  /////////////////////////////////////////////////////////////////
  async login(
    loginDto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const { email, password } = loginDto;

    const user = await this.userService.findByEmail(email);

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled.');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('Email is not verified.');
    }

    const tokens = this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    await this.sessionService.createWithCap({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress,
      userAgent,
    });

    const { password: _, ...safeUser } = user as any;

    return {
      user: safeUser,
      tokens,
    };
  }
}
```

---

## `services/register.service.ts`

```typescript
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
        message: 'Registration failed.',
        error: 'Email is already registered.',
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
      message: 'Registration successful. Please verify your email.',
    };
  }
}
```

---

## `services/logout.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { SessionService } from '../../session/session.service';
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_OPTIONS,
} from '../auth.constants';
import type { Response } from 'express';

////////////////////////////////////////////////////////
//////////////////// Logout Service ////////////////////
////////////////////////////////////////////////////////
// Handles user logout by clearing authentication cookies
// and deleting the associated session from the database.
////////////////////////////////////////////////////////

@Injectable()
export class LogoutService {
  constructor(private readonly sessionService: SessionService) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Logout User //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Clears access and refresh token cookies from the response,
  // then deletes the session matching the refresh token.
  /////////////////////////////////////////////////////////////////
  async logout(response: Response, refreshToken: string) {
    response.clearCookie(ACCESS_TOKEN_COOKIE, ACCESS_TOKEN_COOKIE_OPTIONS);
    response.clearCookie(REFRESH_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE_OPTIONS);

    const session = await this.sessionService.findByRefreshToken(refreshToken);

    if (session) {
      await this.sessionService.delete(session.id);
    }

    return { message: 'Logout successful.' };
  }
}
```

---

## `services/oauth.service.ts`

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

////////////////////////////////////////////////////////
//////////////////// OAuth Service /////////////////////
////////////////////////////////////////////////////////
// Handles OAuth login flow for Google and GitHub providers.
// Supports account creation, account linking by email,
// and email verification enforcement from the provider.
////////////////////////////////////////////////////////

export interface OAuthProfile {
  provider: 'google' | 'github';
  providerId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  emailVerified?: boolean;
}

@Injectable()
export class OAuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// OAuth Login //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Authenticates a user via OAuth provider. Three paths:
  // 1. Existing provider link — user already linked this OAuth account
  // 2. Email match — links OAuth to existing password account (if email verified)
  // 3. New user — creates a new account with the OAuth provider
  // Returns the user (without password) and a token pair.
  /////////////////////////////////////////////////////////////////
  async login(profile: OAuthProfile) {
    let user = await this.userService.findByProvider(
      profile.provider,
      profile.providerId,
    );

    if (user && !user.isActive) {
      throw new UnauthorizedException('Account is disabled.');
    }

    if (!user) {
      user = await this.userService.findByEmail(profile.email);

      if (user) {
        if (profile.emailVerified === false) {
          throw new UnauthorizedException(
            'Email address is not verified with the provider.',
          );
        }

        await this.userService.update(user.id, {
          [`${profile.provider}Id`]: profile.providerId,
        });

        user = await this.userService.findOne(user.id);
      }
    }

    if (!user) {
      user = await this.userService.create({
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatar: profile.avatar,
        password: null,
        emailVerified: true,
        emailVerifiedAt: new Date(),
        [`${profile.provider}Id`]: profile.providerId,
      });
    }

    const tokens = this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    await this.sessionService.createWithCap({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const { password: _, ...safeUser } = user as any;

    return {
      user: safeUser,
      tokens,
    };
  }
}
```

---

## `services/password-reset.service.ts`

```typescript
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { MailService } from '../../mail/mail.service';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async sendResetEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      return;
    }

    const token = this.tokenService.generatePasswordResetToken({
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
    });

    const resetUrl = `${this.configService.getOrThrow<string>(
      'FRONTEND_URL',
    )}/reset-password?token=${token}`;

    await this.mailService.sendPasswordResetEmail(
      user.email,
      user.firstName,
      resetUrl,
    );
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const payload = this.tokenService.verifyPasswordResetToken(token);

    const user = await this.userService.findByEmail(payload.email);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (!user.password) {
      throw new BadRequestException('This account does not use password login.');
    }

    if (payload.tokenVersion !== undefined && payload.tokenVersion !== user.tokenVersion) {
      throw new BadRequestException('Reset token has already been used.');
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);

    if (isSamePassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    await this.userService.update(user.id, {
      password: newPassword,
      tokenVersion: user.tokenVersion + 1,
    });

    await this.sessionService.deleteUserSessions(user.id);
  }
}
```

---

## `services/email-verification.service.ts`

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../../mail/mail.service';
import { User } from '../../user/entities/user.entity';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

///////////////////////////////////////////////////////////////////
////////////////////// Email Verification Service ////////////////
///////////////////////////////////////////////////////////////////
// Handles email verification token generation, sending verification
// emails, and verifying email tokens.
///////////////////////////////////////////////////////////////////

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  ////////////// Send Verification Email ///////////////////
  //////////////////////////////////////////////////////////

  async sendVerificationEmail(user: User): Promise<void> {
    const token = this.tokenService.generateEmailVerificationToken({
      sub: user.id,
      email: user.email,
    });

    const frontendURL = this.configService.getOrThrow<string>('FRONTEND_URL');
    const verificationUrl = `${frontendURL}/api/v1/auth/verify-email?token=${token}`;

    await this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationUrl,
    );
  }

  //////////////////////////////////////////////////////////
  ///////////// Resend Verification Email //////////////////
  //////////////////////////////////////////////////////////

  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user || user.emailVerified) {
      return;
    }

    await this.sendVerificationEmail(user);
  }

  //////////////////////////////////////////////////////////
  //////////////////// Verify Email ////////////////////////
  //////////////////////////////////////////////////////////

  async verifyEmail(token: string) {
    const payload = this.tokenService.verifyEmailVerificationToken(token);

    const user = await this.userService.findOne(payload.sub);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.emailVerified) {
      return {
        message: 'Email already verified.',
      };
    }

    await this.userService.update(user.id, {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });

    return {
      message: 'Email verified successfully.',
    };
  }
}
```

---

## `services/token-refresh.service.ts`

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

////////////////////////////////////////////////////////
//////////////// Token Refresh Service /////////////////
////////////////////////////////////////////////////////
// Handles refresh token rotation: validates the existing
// refresh token, deletes the old session, generates new
// token pair, and creates a new session.
////////////////////////////////////////////////////////

@Injectable()
export class TokenRefreshService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Refresh Token ///////////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates the refresh token JWT, verifies the session exists
  // and the account is active, then rotates: deletes old session,
  // generates new access + refresh tokens, creates new session.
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

    await this.sessionService.delete(session.id);

    const tokens = this.tokenService.generateTokens({
      sub: payload.sub,
      email: payload.email,
      tokenVersion: session.user.tokenVersion,
    });

    await this.sessionService.create({
      user: session.user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return tokens;
  }
}
```

---

## `strategies/jwt.strategy.ts`

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';

import { ACCESS_TOKEN_COOKIE } from '../auth.constants';
import { UserService } from '../../user/user.service';
import { JwtPayload } from '../services/token.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const cookies = request.cookies as Record<string, string | undefined>;

          return cookies[ACCESS_TOKEN_COOKIE] ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate Access Token ///////////////////
  /////////////////////////////////////////////////////////////////
  // Fetches user by ID from JWT payload. Throws UnauthorizedException
  // if user not found or inactive.
  /////////////////////////////////////////////////////////////////
  async validate(payload: JwtPayload) {
    const user = await this.userService.findOne(payload.sub);

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    if (
      payload.tokenVersion !== undefined &&
      payload.tokenVersion !== user.tokenVersion
    ) {
      throw new UnauthorizedException();
    }

    return user;
  }
}
```

---

## `strategies/jwt-refresh.strategy.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../services/token.service';
import type { Request } from 'express';
import { REFRESH_TOKEN_COOKIE } from '../auth.constants';

///////////////////////////////////////////////////////////////////
////////////////////// JWT Refresh Strategy //////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for JWT refresh token validation.
// Extracts refresh token from cookie and validates against
// JWT_REFRESH_SECRET.
///////////////////////////////////////////////////////////////////

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const cookies = request.cookies as Record<string, string | undefined>;

          return cookies[REFRESH_TOKEN_COOKIE] ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate Refresh Token //////////////////
  /////////////////////////////////////////////////////////////////
  // Returns the decoded JWT payload if the token is valid.
  /////////////////////////////////////////////////////////////////
  validate(payload: JwtPayload): JwtPayload {
    return payload;
  }
}
```

---

## `strategies/github.strategy.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-github2';

import { OAuthService } from '../services/oauth.service';

///////////////////////////////////////////////////////////////////
////////////////////// GitHub Strategy ///////////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for GitHub OAuth authentication.
// Handles GitHub profile extraction and OAuth login flow.
///////////////////////////////////////////////////////////////////

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(
    configService: ConfigService,
    private readonly oauthService: OAuthService,
  ) {
    super({
      clientID: configService.getOrThrow<string>('GITHUB_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GITHUB_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GITHUB_CALLBACK_URL'),
      scope: ['user:email'],
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate GitHub Profile /////////////////
  /////////////////////////////////////////////////////////////////
  // Extracts email from GitHub profile and delegates to OAuthService
  // for user lookup or creation.
  /////////////////////////////////////////////////////////////////
  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;
    const emailVerified = (profile.emails?.[0] as Record<string, unknown>)?.verified === true;

    if (!email) {
      throw new Error('GitHub account does not have a public email.');
    }

    return this.oauthService.login({
      provider: 'github',
      providerId: profile.id,
      email,
      firstName: profile.username ?? '',
      lastName: '',
      avatar: profile.photos?.[0]?.value,
      emailVerified,
    });
  }
}
```

---

## `strategies/google.strategy.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

import { OAuthService } from '../services/oauth.service';

///////////////////////////////////////////////////////////////////
////////////////////// Google Strategy ///////////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for Google OAuth authentication.
// Handles Google profile extraction and OAuth login flow.
///////////////////////////////////////////////////////////////////

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    configService: ConfigService,
    private readonly oauthService: OAuthService,
  ) {
    super({
      clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate Google Profile /////////////////
  /////////////////////////////////////////////////////////////////
  // Extracts email from Google profile and delegates to OAuthService
  // for user lookup or creation.
  /////////////////////////////////////////////////////////////////
  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;

    if (!email) {
      throw new Error('Google account does not have an email address.');
    }

    return this.oauthService.login({
      provider: 'google',
      providerId: profile.id,
      email,
      firstName: profile.name?.givenName ?? '',
      lastName: profile.name?.familyName ?? '',
      avatar: profile.photos?.[0]?.value,
      emailVerified: profile.emails?.[0]?.verified === true,
    });
  }
}
```

---

# User Module

---

## `user.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { FindAllUsersService } from './services/findAllUsers.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UserController],
  providers: [UserService, FindAllUsersService],
  exports: [UserService],
})
export class UserModule {}
```

---

## `user.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindAllUsersService } from './services/findAllUsers.service';
import { FilterUsersDto } from './dto/filter-users.dto';
import { UsersResponse } from './interfaces/users-response.interface';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly findAllUsersService: FindAllUsersService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const { password, ...rest } = createUserDto;
    const user = this.userRepository.create({
      ...rest,
      password: password ? await bcrypt.hash(password, 12) : null,
    });
    return this.userRepository.save(user);
  }

  async findAll(filters: FilterUsersDto): Promise<UsersResponse> {
    return this.findAllUsersService.findAll(filters, this.userRepository);
  }

  async findOne(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findByProvider(
    provider: 'google' | 'github',
    providerId: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where:
        provider === 'google'
          ? { googleId: providerId }
          : { githubId: providerId },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User | null> {
    const { password, ...rest } = updateUserDto;

    const updateData: Record<string, unknown> = { ...rest };

    if (password !== undefined) {
      updateData.password = password ? await bcrypt.hash(password, 12) : null;
    }

    await this.userRepository.update(id, updateData);
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.userRepository.softDelete(id);
  }
}
```

---

## `user.controller.ts`

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiCookieAuth,
} from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { FilterUsersDto } from './dto/filter-users.dto';
import { UserResponseDto, UsersResponseDto } from '../common/dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRoleEnum } from './enums/UserRole.enum';
import { CsrfGuard } from '../auth/guards/csrf.guard';

@ApiTags('Users')
@ApiCookieAuth()
@UseGuards(RolesGuard)
@Roles(UserRoleEnum.ADMIN)
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @UseGuards(CsrfGuard)
  @Post()
  @ApiOperation({
    summary: 'Create a new user',
    description: 'Creates a new user account with the provided details.',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: 201,
    description: 'User created successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Admin role required.',
  })
  @ApiResponse({
    status: 409,
    description: 'User with this email already exists.',
  })
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  @ApiOperation({
    summary: 'List all users',
    description:
      'Retrieves a paginated list of users with optional filters for search, email, status, and date ranges.',
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of users.',
    type: UsersResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid query parameters.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Admin role required.',
  })
  findAll(@Query() filters: FilterUsersDto) {
    return this.userService.findAll(filters);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user by ID',
    description: 'Retrieves a single user by their unique identifier.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'User found.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Admin role required.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findOne(id);
  }

  @UseGuards(CsrfGuard)
  @Patch(':id')
  @ApiOperation({
    summary: 'Update user',
    description:
      'Updates a user with the provided fields. Only provided fields are updated.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully.',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Admin role required.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @UseGuards(CsrfGuard)
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete user',
    description:
      'Soft-deletes a user by their unique identifier. The user is not permanently removed from the database.',
  })
  @ApiParam({
    name: 'id',
    description: 'User UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'User deleted successfully.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden. Admin role required.',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found.',
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.remove(id);
  }
}
```

---

## `user.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserService } from './user.service';
import { User } from './entities/user.entity';
import { FindAllUsersService } from './services/findAllUsers.service';

describe('UserService', () => {
  let service: UserService;

  const mockUserRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockFindAllUsersService = {
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: FindAllUsersService,
          useValue: mockFindAllUsersService,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

---

## `user.controller.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  let controller: UserController;

  const mockUserService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [
        {
          provide: UserService,
          useValue: mockUserService,
        },
      ],
    }).compile();

    controller = module.get<UserController>(UserController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
```

---

## `entities/user.entity.ts`

```typescript
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';

import { UserRoleEnum } from '../enums/UserRole.enum';
import { Session } from '../../session/entities/session.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
  })
  email: string;

  @Exclude()
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  password: string | null;

  @Column({
    type: 'varchar',
    length: 100,
  })
  firstName: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  lastName: string;

  @Column({
    type: 'enum',
    enum: UserRoleEnum,
    default: UserRoleEnum.USER,
  })
  role: UserRoleEnum;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  avatar: string | null;

  @Column({
    type: 'boolean',
    default: false,
  })
  emailVerified: boolean;

  @Column({
    type: 'boolean',
    default: true,
  })
  isActive: boolean;

  @Column({
    type: 'int',
    default: 0,
  })
  tokenVersion: number;

  @Column({
    type: 'timestamptz',
    nullable: true,
  })
  emailVerifiedAt: Date | null;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  googleId: string | null;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  githubId: string | null;

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamptz',
  })
  updatedAt: Date;

  @DeleteDateColumn({
    type: 'timestamptz',
    nullable: true,
  })
  deletedAt: Date | null;

  @OneToMany(() => Session, (session) => session.user)
  sessions: Session[];
}
```

---

## `enums/UserRole.enum.ts`

```typescript
export enum UserRoleEnum {
  USER = 'user',
  ADMIN = 'admin',
}
```

---

## `dto/create-user.dto.ts`

```typescript
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'User email address',
    example: 'john@example.com',
    maxLength: 255,
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'securePassword123',
    minLength: 8,
  })
  @ValidateIf((_obj, value) => value !== null)
  @IsString()
  @MinLength(8)
  password: string | null;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
    maxLength: 100,
  })
  @IsString()
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
    maxLength: 100,
  })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    description: 'User avatar URL',
    example: 'https://example.com/avatar.jpg',
  })
  @IsOptional()
  @IsString()
  avatar?: string;

  @ApiPropertyOptional({
    description: 'Whether the user email is verified',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @ApiPropertyOptional({
    description: 'Timestamp when the email was verified',
    example: '2025-01-15T10:30:00.000Z',
  })
  @IsOptional()
  emailVerifiedAt?: Date | null;
}
```

---

## `dto/update-user.dto.ts`

```typescript
import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional, Min } from 'class-validator';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsInt()
  @Min(0)
  tokenVersion?: number;
}
```

---

## `dto/filter-users.dto.ts`

```typescript
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Filter Users DTO ////////////////////
//////////////////////////////////////////////////////////

export class FilterUsersDto {
  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @ApiPropertyOptional({
    description: 'Search term to filter by name or email',
    example: 'john',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by exact email address',
    example: 'john@example.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    description: 'Filter by active status',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Filter by email verification status',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  emailVerified?: boolean;

  @ApiPropertyOptional({
    description: 'Filter users created after this date',
    example: '2025-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  createdFrom?: string;

  @ApiPropertyOptional({
    description: 'Filter users created before this date',
    example: '2025-12-31T23:59:59.000Z',
  })
  @IsOptional()
  @IsDateString()
  createdTo?: string;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    enum: ['firstName', 'lastName', 'email', 'createdAt', 'updatedAt'],
    example: 'createdAt',
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['firstName', 'lastName', 'email', 'createdAt', 'updatedAt'])
  sortBy = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    example: 'DESC',
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC';
}
```

---

## `interfaces/users-response.interface.ts`

```typescript
import { User } from '../entities/user.entity';

export interface UsersResponse {
  data: User[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
```

---

## `services/findAllUsers.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { FilterUsersDto } from '../dto/filter-users.dto';
import { User } from '../entities/user.entity';
import { UsersResponse } from '../interfaces/users-response.interface';

@Injectable()
export class FindAllUsersService {
  async findAll(
    filter: FilterUsersDto,
    userRepository: Repository<User>,
  ): Promise<UsersResponse> {
    const {
      page,
      limit,
      search,
      email,
      isActive,
      emailVerified,
      createdFrom,
      createdTo,
      sortBy,
      sortOrder,
    } = filter;

    const query = userRepository.createQueryBuilder('user');

    if (search) {
      query.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        {
          search: `%${search}%`,
        },
      );
    }

    if (email) {
      query.andWhere('user.email ILIKE :email', {
        email: `%${email}%`,
      });
    }

    if (isActive !== undefined) {
      query.andWhere('user.isActive = :isActive', { isActive });
    }

    if (emailVerified !== undefined) {
      query.andWhere('user.emailVerified = :emailVerified', {
        emailVerified,
      });
    }

    if (createdFrom) {
      query.andWhere('user.createdAt >= :createdFrom', {
        createdFrom,
      });
    }

    if (createdTo) {
      query.andWhere('user.createdAt <= :createdTo', {
        createdTo,
      });
    }

    query
      .orderBy(`user.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
```

---

# Session Module

---

## `session.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from './entities/session.entity';
import { SessionService } from './session.service';

///////////////////////////////////////////////////////////////////
////////////////////// Session Module ////////////////////////////
///////////////////////////////////////////////////////////////////
// Manages user session entities and provides session CRUD
// operations. Exports SessionService for auth module usage.
///////////////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Session])],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
```

---

## `session.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Session } from './entities/session.entity';
import { createHash } from 'crypto';

///////////////////////////////////////////////////////////////////
////////////////////// Session Service ///////////////////////////
///////////////////////////////////////////////////////////////////
// Manages user session lifecycle including creation, lookup,
// and deletion. Refresh tokens are hashed before storage.
///////////////////////////////////////////////////////////////////

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Create Session //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a new session with a hashed refresh token.
  /////////////////////////////////////////////////////////////////
  async create(session: Partial<Session> & { ipAddress?: string; userAgent?: string }): Promise<Session> {
    if (!session.refreshToken) {
      throw new Error('Refresh token is required to create a session.');
    }

    const hashedToken = this.hashToken(session.refreshToken);
    const entity = this.sessionRepository.create({
      ...session,
      refreshToken: hashedToken,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    });
    return this.sessionRepository.save(entity);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Find Session by Refresh Token ///////////
  /////////////////////////////////////////////////////////////////
  // Finds a session by its hashed refresh token with user relation.
  /////////////////////////////////////////////////////////////////
  findByRefreshToken(refreshToken: string) {
    const hashed = this.hashToken(refreshToken);
    return this.sessionRepository.findOne({
      where: { refreshToken: hashed },
      relations: {
        user: true,
      },
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Find User Sessions //////////////////////
  /////////////////////////////////////////////////////////////////
  // Returns all sessions for a specific user with user relation.
  /////////////////////////////////////////////////////////////////
  findUserSessions(userId: string) {
    return this.sessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .where('user.id = :userId', { userId })
      .getMany();
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete Session //////////////////////////
  /////////////////////////////////////////////////////////////////
  // Deletes a single session by ID.
  /////////////////////////////////////////////////////////////////
  delete(id: string) {
    return this.sessionRepository.delete(id);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete User Sessions ////////////////////
  /////////////////////////////////////////////////////////////////
  // Deletes all sessions for a user using TypeORM query builder.
  // Returns void after completion.
  /////////////////////////////////////////////////////////////////
  deleteUserSessions(userId: string): Promise<void> {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .from(Session)
      .where('"userId" = :userId', { userId })
      .execute()
      .then(() => undefined);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Create Session With Cap /////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a new session, evicting the oldest if the user
  // already has maxSessions sessions (default 10).
  /////////////////////////////////////////////////////////////////
  async createWithCap(
    session: Partial<Session> & { ipAddress?: string; userAgent?: string },
    maxSessions = 10,
  ): Promise<Session> {
    if (!session.user?.id) {
      throw new Error('User is required to create a session with cap.');
    }

    const sessions = await this.findUserSessions(session.user.id);

    if (sessions.length >= maxSessions) {
      await this.deleteOldestSession(session.user.id);
    }

    return this.create(session);
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Delete Oldest Session ///////////////////
  /////////////////////////////////////////////////////////////////
  // Finds and deletes the oldest session for a user.
  // Used to enforce session limit (max 10 per user).
  /////////////////////////////////////////////////////////////////
  async deleteOldestSession(userId: string): Promise<void> {
    const oldest = await this.sessionRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
      order: {
        createdAt: 'ASC',
      },
      relations: {
        user: true,
      },
    });

    if (oldest) {
      await this.delete(oldest.id);
    }
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Hash Token //////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Creates a SHA-256 hash of the token for secure storage.
  /////////////////////////////////////////////////////////////////
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
```

---

## `session.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SessionService } from './session.service';
import { Session } from './entities/session.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Session Service Spec //////////////////////
///////////////////////////////////////////////////////////////////

describe('SessionService', () => {
  let service: SessionService;

  const mockSessionRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionService,
        {
          provide: getRepositoryToken(Session),
          useValue: mockSessionRepository,
        },
      ],
    }).compile();

    service = module.get<SessionService>(SessionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

---

## `entities/session.entity.ts`

```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity';

///////////////////////////////////////////////////////////////////
////////////////////// Session Entity ////////////////////////////
///////////////////////////////////////////////////////////////////
// Database entity representing a user session. Stores hashed
// refresh tokens and session metadata for authentication.
///////////////////////////////////////////////////////////////////

@Entity('user_sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  user: User;

  @Index({ unique: true })
  @Column()
  refreshToken: string;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
```
