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

        if (!user.emailVerified) {
          throw new UnauthorizedException(
            'An account with this email exists but is not verified. Please verify it before linking a social login.',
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

    return {
      user,
      tokens,
    };
  }
}
