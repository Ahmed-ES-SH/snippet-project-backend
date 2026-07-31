import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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
  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    const { email, password } = loginDto;

    const user = await this.userService.findByEmail(email);

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    // Account-level brute-force protection
    if (
      user.failedLoginAttempts >= 5 &&
      user.lockedUntil &&
      user.lockedUntil > new Date()
    ) {
      throw new UnauthorizedException(
        'Account temporarily locked. Try again later.',
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      const failedAttempts = (user.failedLoginAttempts || 0) + 1;
      const lockUntil =
        failedAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
      await this.userService.updateLoginAttempts(
        user.id,
        failedAttempts,
        lockUntil,
      );
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
      });
    }

    // Reset failed attempts on successful login
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await this.userService.updateLoginAttempts(user.id, 0, null);
    }

    if (!user.isActive) {
      throw new ForbiddenException('Account is disabled.'); // 403
    }

    if (!user.emailVerified) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Email is not verified.',
        code: 'EMAIL_NOT_VERIFIED',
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
      ipAddress,
      userAgent,
    });

    return {
      user,
      tokens,
    };
  }
}
