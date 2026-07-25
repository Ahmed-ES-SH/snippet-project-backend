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
