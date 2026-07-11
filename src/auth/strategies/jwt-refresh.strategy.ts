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
