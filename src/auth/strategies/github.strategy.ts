import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-github2';

import { OAuthService } from '../services/oauth.service';

///////////////////////////////////////////////////////////////////
////////////////////// GitHub Strategy ///////////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for GitHub OAuth authentication.
// Handles GitHub profile extraction and OAuth login flow.
///////////////////////////////////////////////////////////////////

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

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate GitHub Profile /////////////////
  /////////////////////////////////////////////////////////////////
  // Extracts email from GitHub profile and delegates to OAuthService
  // for user lookup or creation.
  /////////////////////////////////////////////////////////////////
  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;
    const emailVerified =
      (profile.emails?.[0] as Record<string, unknown>)?.verified === true;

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
      emailVerified,
    });
  }
}
