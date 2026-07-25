import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

import { OAuthService } from '../services/oauth.service';

///////////////////////////////////////////////////////////////////
////////////////////// Google Strategy ///////////////////////////
///////////////////////////////////////////////////////////////////
// Passport strategy for Google OAuth authentication.
// Handles Google profile extraction and OAuth login flow.
///////////////////////////////////////////////////////////////////

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    configService: ConfigService,
    private readonly oauthService: OAuthService,
  ) {
    super({
      clientID: configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
      scope: ['email', 'profile'],
    });
  }

  /////////////////////////////////////////////////////////////////
  ////////////////////// Validate Google Profile /////////////////
  /////////////////////////////////////////////////////////////////
  // Extracts email from Google profile and delegates to OAuthService
  // for user lookup or creation.
  /////////////////////////////////////////////////////////////////
  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;

    if (!email) {
      throw new Error('Google account does not have an email address.');
    }

    return this.oauthService.login({
      provider: 'google',
      providerId: profile.id,
      email,
      firstName: profile.name?.givenName ?? '',
      lastName: profile.name?.familyName ?? '',
      avatar: profile.photos?.[0]?.value,
      emailVerified: profile.emails?.[0]?.verified === true,
    });
  }
}
