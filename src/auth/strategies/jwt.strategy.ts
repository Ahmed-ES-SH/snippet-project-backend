import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';

import { ACCESS_TOKEN_COOKIE } from '../auth.constants';
import { UserService } from '../../user/user.service';

///////////////////////////////////////////////////////////////////
////////////////////// JWT Strategy //////////////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for JWT access token validation.
// Extracts access token from cookie, validates, and fetches user.
///////////////////////////////////////////////////////////////////

interface JwtPayload {
  sub: string;
  email: string;
}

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

    return user;
  }
}
