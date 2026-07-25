import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../../mail/mail.service';
import { User } from '../../user/entities/user.entity';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

///////////////////////////////////////////////////////////////////
////////////////////// Email Verification Service ////////////////
///////////////////////////////////////////////////////////////////
// Handles email verification token generation, sending verification
// emails, and verifying email tokens.
///////////////////////////////////////////////////////////////////

@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  ////////////// Send Verification Email ///////////////////
  //////////////////////////////////////////////////////////

  async sendVerificationEmail(user: User): Promise<void> {
    const token = this.tokenService.generateEmailVerificationToken({
      sub: user.id,
      email: user.email,
    });

    const frontendURL = this.configService.getOrThrow<string>('FRONTEND_URL');
    const verificationUrl = `${frontendURL}/api/v1/auth/verify-email?token=${token}`;

    await this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationUrl,
    );
  }

  //////////////////////////////////////////////////////////
  ///////////// Resend Verification Email //////////////////
  //////////////////////////////////////////////////////////

  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user || user.emailVerified) {
      return;
    }

    await this.sendVerificationEmail(user);
  }

  //////////////////////////////////////////////////////////
  //////////////////// Verify Email ////////////////////////
  //////////////////////////////////////////////////////////

  async verifyEmail(token: string) {
    const payload = this.tokenService.verifyEmailVerificationToken(token);

    const user = await this.userService.findOne(payload.sub);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (user.emailVerified) {
      return {
        message: 'Email already verified.',
      };
    }

    await this.userService.update(user.id, {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });

    return {
      message: 'Email verified successfully.',
    };
  }
}
