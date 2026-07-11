import * as bcrypt from 'bcrypt';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../../mail/mail.service';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

///////////////////////////////////////////////////////////////////
////////////////////// Password Reset Service ////////////////////
///////////////////////////////////////////////////////////////////
// Handles password reset flow including sending reset emails and
// validating reset tokens to update passwords.
///////////////////////////////////////////////////////////////////

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  ////////////// Send Password Reset Email /////////////////
  //////////////////////////////////////////////////////////

  async sendResetEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    // لا نكشف وجود الحساب أو عدمه
    if (!user) {
      return;
    }

    const token = this.tokenService.generatePasswordResetToken({
      sub: user.id,
      email: user.email,
    });

    const resetUrl = `${this.configService.getOrThrow<string>(
      'FRONTEND_URL',
    )}/reset-password?token=${token}`;

    await this.mailService.sendPasswordResetEmail(
      user.email,
      user.firstName,
      resetUrl,
    );
  }

  //////////////////////////////////////////////////////////
  ////////////////// Reset Password ////////////////////////
  //////////////////////////////////////////////////////////

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const payload = this.tokenService.verifyPasswordResetToken(token);

    const user = await this.userService.findOne(payload.sub);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const isSamePassword = await bcrypt.compare(newPassword, user.password!);

    if (isSamePassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    await this.userService.update(user.id, {
      password: hashedPassword,
    });

    // تسجيل خروج جميع الأجهزة
    await this.sessionService.deleteUserSessions(user.id);
  }
}
