# All Modules Source Code

---

## src/auth/auth.constants.ts

```ts
import { CookieOptions } from 'express';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

export const ACCESS_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 15 * 60 * 1000,
};

export const REFRESH_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
```

---

## src/auth/auth.controller.ts

```ts
import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  Get,
  Req,
  Query,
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
import type { AuthRequest } from './interfaces/auth-request.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDTO) {
    return this.authService.register(registerDto);
  }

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

  @Post('refresh')
  refresh(
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing.');
    }

    const tokens = this.authService.refreshToken(refreshToken);

    this.setAuthCookies(response, tokens.accessToken, tokens.refreshToken);

    return {
      message: 'Token refreshed.',
    };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(ACCESS_TOKEN_COOKIE);

    response.clearCookie(REFRESH_TOKEN_COOKIE);

    return {
      message: 'Logout successful.',
    };
  }

  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }

  @Public()
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDTO) {
    await this.authService.forgotPassword(dto);

    return {
      message: 'If an account exists, a password reset email has been sent.',
    };
  }

  @Public()
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDTO) {
    await this.authService.resetPassword(dto);

    return {
      message: 'Password reset successfully.',
    };
  }

  @Public()
  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  @Get('github')
  @Public()
  @UseGuards(AuthGuard('github'))
  githubLogin(): void {}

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

  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleLogin(): void {}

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

## src/auth/auth.controller.spec.ts

```ts
import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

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

## src/auth/auth.module.ts

```ts
import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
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
import { LocalStrategy } from './strategies/local.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { GithubStrategy } from './strategies/github.strategy';
import { PasswordResetService } from './services/password-reset.service';
import { OAuthService } from './services/oauth.service';
import { RolesGuard } from './guards/roles.guard';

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

    JwtStrategy,
    JwtRefreshStrategy,
    LocalStrategy,
    GoogleStrategy,
    GithubStrategy,

    RolesGuard,
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
```

---

## src/auth/auth.service.ts

```ts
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
```

---

## src/auth/auth.service.spec.ts

```ts
import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from './auth.service';

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { TokenService } from './services/token.service';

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
          },
        },
        {
          provide: TokenService,
          useValue: {
            verifyRefreshToken: jest.fn(),
            generateTokens: jest.fn(),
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

## src/auth/dto/login.dto.ts

```ts
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';

export class LoginDTO {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @MinLength(3)
  password: string;
}
```

---

## src/auth/dto/register.dto.ts

```ts
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDTO {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[A-Za-z\s'-]+$/, {
    message:
      'First name may only contain letters, spaces, apostrophes, and hyphens.',
  })
  firstName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[A-Za-z\s'-]+$/, {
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
  @IsString()
  avatar?: string;
}
```

---

## src/auth/dto/refresh-token.dto.ts

```ts
import { IsString } from 'class-validator';

export class RefreshTokenDTO {
  @IsString()
  refreshToken: string;
}
```

---

## src/auth/dto/reset-password.dto.ts

```ts
import { IsString, MinLength, MaxLength } from 'class-validator';

export class ResetPasswordDTO {
  @IsString()
  token: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword: string;
}
```

---

## src/auth/dto/forgot-password.dto.ts

```ts
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDTO {
  @IsEmail()
  @MaxLength(255)
  email: string;
}
```

---

## src/auth/decorators/current-user.decorator.ts

```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
import { User } from 'src/user/entities/user.entity';

export const CurrentUser = createParamDecorator(
  (property: keyof User | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;

    return property ? user?.[property] : user;
  },
);
```

---

## src/auth/decorators/roles.decorator.ts

```ts
import { SetMetadata } from '@nestjs/common';
import { UserRoleEnum } from 'src/user/enums/UserRole.enum';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRoleEnum[]) =>
  SetMetadata(ROLES_KEY, roles);
```

---

## src/auth/decorators/public.decorator.ts

```ts
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

---

## src/auth/guards/roles.guard.ts

```ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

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

## src/auth/guards/local-auth.guard.ts

```ts
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
```

---

## src/auth/guards/jwt-auth.guard.ts

```ts
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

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

## src/auth/interfaces/auth-request.interface.ts

```ts
import { Request } from 'express';
import { User } from '../../user/entities/user.entity';

export interface AuthRequest extends Request {
  user: User;
  cookies: {
    access_token?: string;
    refresh_token?: string;
  };
}
```

---

## src/auth/interfaces/OAuth-login-result.interface.ts

```ts
import { User } from 'src/user/entities/user.entity';

export interface OAuthLoginResult {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}
```

---

## src/auth/interfaces/authenticated-request.interface.ts

```ts
import { Request } from 'express';

import { User } from '../../user/entities/user.entity';

export interface AuthenticatedRequest extends Request {
  user: User;
}
```

---

## src/auth/services/login.service.ts

```ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginDTO } from '../dto/login.dto';
import { UserService } from '../../user/user.service';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

@Injectable()
export class LoginService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  async login(loginDto: LoginDTO) {
    const { email, password } = loginDto;

    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.password) {
      throw new UnauthorizedException(
        'This account does not support password login.',
      );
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
    });

    await this.sessionService.create({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
      user,
      tokens,
    };
  }
}
```

---

## src/auth/services/register.service.ts

```ts
import * as bcrypt from 'bcrypt';
import { ConflictException, Injectable } from '@nestjs/common';
import { UserService } from '../../user/user.service';
import { RegisterDTO } from '../dto/register.dto';
import { EmailVerificationService } from './email-verification.service';

@Injectable()
export class RegisterService {
  constructor(
    private readonly userService: UserService,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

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
```

---

## src/auth/services/token.service.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

export interface JwtPayload {
  sub: string;
  email: string;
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

  generateAccessToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.configService.getOrThrow<number>('JWT_EXPIRES_IN'),
    });
  }

  generateRefreshToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.getOrThrow<number>(
        'REFRESH_TOKEN_EXPIRES_IN',
      ),
    });
  }

  generateTokens(payload: JwtPayload): Tokens {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
    };
  }

  verifyAccessToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  verifyRefreshToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
    });
  }

  decodeToken(token: string): JwtPayload | null {
    return this.jwtService.decode(token);
  }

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

  verifyEmailVerificationToken(token: string): JwtPayload {
    return this.jwtService.verify<JwtPayload>(token, {
      secret: this.configService.getOrThrow<string>(
        'JWT_EMAIL_VERIFICATION_SECRET',
      ),
    });
  }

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

## src/auth/services/email-verification.service.ts

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../../mail/mail.service';
import { User } from '../../user/entities/user.entity';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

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

## src/auth/services/password-reset.service.ts

```ts
import * as bcrypt from 'bcrypt';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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

  //////////////////////////////////////////////////////////
  ////////////// Send Password Reset Email /////////////////
  //////////////////////////////////////////////////////////

  async sendResetEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      return;
    }

    const token = this.tokenService.generatePasswordResetToken({
      sub: user.id,
      email: user.email,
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

  //////////////////////////////////////////////////////////
  ////////////////// Reset Password ////////////////////////
  //////////////////////////////////////////////////////////

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const payload = this.tokenService.verifyPasswordResetToken(token);

    const user = await this.userService.findOne(payload.sub);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await this.userService.update(user.id, {
      password: hashedPassword,
    });

    await this.sessionService.deleteUserSessions(user.id);
  }
}
```

---

## src/auth/services/oauth.service.ts

```ts
import { Injectable } from '@nestjs/common';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';
import { randomUUID } from 'crypto';

export interface OAuthProfile {
  provider: 'google' | 'github';
  providerId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
}

@Injectable()
export class OAuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  async login(profile: OAuthProfile) {
    let user = await this.userService.findByProvider(
      profile.provider,
      profile.providerId,
    );

    if (!user) {
      user = await this.userService.findByEmail(profile.email);

      if (user) {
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
        password: randomUUID(),
        emailVerified: true,
        emailVerifiedAt: new Date(),
        [`${profile.provider}Id`]: profile.providerId,
      });
    }

    const tokens = this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
    });

    await this.sessionService.create({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
      user,
      tokens,
    };
  }
}
```

---

## src/auth/strategies/jwt.strategy.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';

import { ACCESS_TOKEN_COOKIE } from '../auth.constants';

interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(configService: ConfigService) {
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

  validate(payload: JwtPayload): JwtPayload {
    return payload;
  }
}
```

---

## src/auth/strategies/jwt-refresh.strategy.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../services/token.service';
import type { Request } from 'express';
import { REFRESH_TOKEN_COOKIE } from '../auth.constants';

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

  validate(payload: JwtPayload): JwtPayload {
    return payload;
  }
}
```

---

## src/auth/strategies/local.strategy.ts

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      usernameField: 'email',
      passwordField: 'password',
    });
  }

  async validate(email: string, password: string) {
    return {
      email,
      password,
    };
  }
}
```

---

## src/auth/strategies/google.strategy.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

import { OAuthService } from '../services/oauth.service';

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
    });
  }
}
```

---

## src/auth/strategies/github.strategy.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-github2';

import { OAuthService } from '../services/oauth.service';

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

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;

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
    });
  }
}
```

---

## src/mail/mail.module.ts

```ts
import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { MailerModule } from '@nestjs-modules/mailer';
import { MAILER_MODULE_CONFIG } from 'config/mailer.config';

@Module({
  imports: [MailerModule.forRootAsync(MAILER_MODULE_CONFIG)],
  controllers: [MailController],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
```

---

## src/mail/mail.service.ts

```ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  //////////////////// Send Email ///////////////////////////
  //////////////////////////////////////////////////////////

  private async send(
    to: string,
    subject: string,
    template: string,
    context: Record<string, unknown>,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to,
      from: this.configService.getOrThrow<string>('MAIL_FROM'),
      subject,
      template,
      context,
    });
  }

  //////////////////////////////////////////////////////////
  /////////////// Verification Email ///////////////////////
  //////////////////////////////////////////////////////////

  async sendVerificationEmail(
    email: string,
    firstName: string,
    verificationUrl: string,
  ): Promise<void> {
    await this.send(email, 'Verify your email address', 'verify-email', {
      firstName,
      verificationUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ///////////////// Password Reset //////////////////////////
  //////////////////////////////////////////////////////////

  async sendPasswordResetEmail(
    email: string,
    firstName: string,
    resetUrl: string,
  ): Promise<void> {
    await this.send(email, 'Reset your password', 'reset-password', {
      firstName,
      resetUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ////////////////////// Welcome ////////////////////////////
  //////////////////////////////////////////////////////////

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    await this.send(email, 'Welcome!', 'welcome', {
      firstName,
    });
  }
}
```

---

## src/mail/mail.controller.ts

```ts
import { Controller } from '@nestjs/common';
import { MailService } from './mail.service';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}
}
```

---

## src/mail/templates/reset-password.hbs

*(empty file)*

---

## src/mail/templates/verify-email.hbs

*(empty file)*

---

## src/session/entities/session.entity.ts

```ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity';

@Entity('user_sessions')
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  user: User;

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

---

## src/session/session.module.ts

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from './entities/session.entity';
import { SessionService } from './session.service';
import { SessionController } from './session.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Session])],
  controllers: [SessionController],
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}
```

---

## src/session/session.service.ts

```ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Session } from './entities/session.entity';

@Injectable()
export class SessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  create(session: Partial<Session>) {
    const entity = this.sessionRepository.create(session);

    return this.sessionRepository.save(entity);
  }

  findByRefreshToken(refreshToken: string) {
    return this.sessionRepository.findOne({
      where: { refreshToken },
      relations: {
        user: true,
      },
    });
  }

  findUserSessions(userId: string) {
    return this.sessionRepository
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.user', 'user')
      .where('user.id = :userId', { userId })
      .getMany();
  }

  delete(id: string) {
    return this.sessionRepository.delete(id);
  }

  deleteAll(userId: string) {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .where(
        `userId IN (
          SELECT id FROM users WHERE id = :userId
        )`,
        { userId },
      )
      .execute();
  }

  deleteUserSessions(userId: string): Promise<void> {
    return this.sessionRepository
      .createQueryBuilder()
      .delete()
      .from(Session)
      .where('"userId" = :userId', { userId })
      .execute()
      .then(() => undefined);
  }
}
```

---

## src/session/session.service.spec.ts

```ts
import { Test, TestingModule } from '@nestjs/testing';
import { SessionService } from './session.service';

describe('SessionService', () => {
  let service: SessionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SessionService],
    }).compile();

    service = module.get<SessionService>(SessionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
```

---

## src/session/session.controller.ts

```ts
import { Controller } from '@nestjs/common';
import { SessionService } from './session.service';

@Controller('session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}
}
```

---

## src/session/session.controller.spec.ts

```ts
import { Test, TestingModule } from '@nestjs/testing';
import { SessionController } from './session.controller';
import { SessionService } from './session.service';

describe('SessionController', () => {
  let controller: SessionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SessionController],
      providers: [SessionService],
    }).compile();

    controller = module.get<SessionController>(SessionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
```

---

## src/user/entities/user.entity.ts

```ts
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

  @Column({
    type: 'boolean',
    default: true,
  })
  isActive: boolean;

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

## src/user/user.module.ts

```ts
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

## src/user/user.service.ts

```ts
import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindAllUsersService } from './services/findAllUsers.service';
import { FilterUsersDto } from './dto/filter-users.dto';
import { UsersResponse } from './interfaces/users-response.interface';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly findAllUsersService: FindAllUsersService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(createUserDto);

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
    return this.userRepository.findOne({
      where: { email },
    });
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
    await this.userRepository.update(id, updateUserDto);

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.userRepository.softDelete(id);
  }
}
```

---

## src/user/user.service.spec.ts

```ts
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

## src/user/user.controller.ts

```ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { FilterUsersDto } from './dto/filter-users.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  findAll(@Query() filters: FilterUsersDto) {
    return this.userService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }
}
```

---

## src/user/user.controller.spec.ts

```ts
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

## src/user/dto/create-user.dto.ts

```ts
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { UpdateDateColumn } from 'typeorm';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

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
```

---

## src/user/dto/update-user.dto.ts

```ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {}
```

---

## src/user/dto/filter-users.dto.ts

```ts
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

export class FilterUsersDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  emailVerified?: boolean;

  @IsOptional()
  @IsDateString()
  createdFrom?: string;

  @IsOptional()
  @IsDateString()
  createdTo?: string;

  @IsOptional()
  @IsIn(['firstName', 'lastName', 'email', 'createdAt', 'updatedAt'])
  sortBy = 'createdAt';

  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC';
}
```

---

## src/user/services/findAllUsers.service.ts

```ts
import { Repository } from 'typeorm';
import { FilterUsersDto } from '../dto/filter-users.dto';
import { User } from '../entities/user.entity';
import { UsersResponse } from '../interfaces/users-response.interface';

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

## src/user/interfaces/users-response.interface.ts

```ts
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

## src/user/enums/UserRole.enum.ts

```ts
export enum UserRoleEnum {
  USER = 'user',
  ADMIN = 'admin',
}
```

---

**Total: 54 files across 4 modules (auth: 31, mail: 5, session: 6, user: 12)**
