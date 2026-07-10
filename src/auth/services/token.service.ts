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
