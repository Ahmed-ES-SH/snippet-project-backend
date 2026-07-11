import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginDTO } from '../dto/login.dto';
import { UserService } from '../../user/user.service';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

///////////////////////////////////////////////////////////////////
////////////////////// Login Service /////////////////////////////
///////////////////////////////////////////////////////////////////
// Handles user authentication with email/password credentials.
// Validates user status, generates tokens, and manages sessions.
///////////////////////////////////////////////////////////////////

@Injectable()
export class LoginService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Authenticate User ///////////////////////
  /////////////////////////////////////////////////////////////////
  // Validates credentials, checks account status, generates tokens,
  // manages session limit (max 10), and returns user with tokens.
  /////////////////////////////////////////////////////////////////
  async login(loginDto: LoginDTO) {
    const { email, password } = loginDto;

    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.password) {
      throw new UnauthorizedException(
        'This account does not support password login.',
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled.');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('Email is not verified.');
    }

    const tokens = this.tokenService.generateTokens({
      sub: user.id,
      email: user.email,
    });

    const sessions = await this.sessionService.findUserSessions(user.id);

    if (sessions.length >= 10) {
      await this.sessionService.deleteOldestSession(user.id);
    }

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
