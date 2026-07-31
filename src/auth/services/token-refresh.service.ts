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
      // Could be a reused/rotated-out token — treat as compromise.
      // Revoke all sessions for this user defensively.
      await this.sessionService.deleteUserSessions(payload.sub);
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
