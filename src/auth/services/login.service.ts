import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginDto } from '../dto/login.dto';
import { UserService } from '../../user/user.service';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

////////////////////////////////////////////////////////
//////////////////// Login Service /////////////////////
////////////////////////////////////////////////////////
// Handles password-based user authentication. Validates
// credentials, checks account status, generates tokens,
// and creates a session with a 10-session cap.
////////////////////////////////////////////////////////

@Injectable()
export class LoginService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  /////////////////////////////////////////////////////////////////
  ////////////////////// Login User ///////////////////////////////
  /////////////////////////////////////////////////////////////////
  // Authenticates a user by email and password. Validates that
  // the account is active and the email is verified. Returns
  // the user (without password) and a token pair.
  /////////////////////////////////////////////////////////////////
  async login(
    loginDto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const { email, password } = loginDto;

    const user = await this.userService.findByEmail(email);

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials.');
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
      tokenVersion: user.tokenVersion,
    });

    await this.sessionService.createWithCap({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress,
      userAgent,
    });

    const { password: _, ...safeUser } = user as any;

    return {
      user: safeUser,
      tokens,
    };
  }
}
