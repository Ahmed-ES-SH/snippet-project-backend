import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { LoginDTO } from '../dto/login.dto';
import { UserService } from '../../user/user.service';
import { SessionService } from '../../session/session.service';
import { TokenService } from './token.service';

@Injectable()
export class LoginService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  async login(
    loginDto: LoginDTO,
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
    });

    const sessions = await this.sessionService.findUserSessions(user.id);

    if (sessions.length >= 10) {
      await this.sessionService.deleteOldestSession(user.id);
    }

    await this.sessionService.create({
      user,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ipAddress,
      userAgent,
    });

    return {
      user,
      tokens,
    };
  }
}
