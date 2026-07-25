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
