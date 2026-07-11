import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';
import { randomUUID } from 'crypto';

///////////////////////////////////////////////////////////////////
////////////////////// OAuth Service /////////////////////////////
///////////////////////////////////////////////////////////////////
// Handles OAuth authentication for Google and GitHub providers.
// Links existing accounts or creates new ones during OAuth flow.
///////////////////////////////////////////////////////////////////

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

  /////////////////////////////////////////////////////////////////
  ////////////////////// OAuth Login /////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Finds existing user by provider ID or email, links accounts
  // if needed, creates new user if not found, generates tokens,
  // and creates session.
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
