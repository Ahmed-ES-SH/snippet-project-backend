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
