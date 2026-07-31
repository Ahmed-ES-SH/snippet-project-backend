import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { MailService } from '../../mail/mail.service';
import { SessionService } from '../../session/session.service';
import { UserService } from '../../user/user.service';
import { TokenService } from './token.service';

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly tokenService: TokenService,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async sendResetEmail(email: string): Promise<void> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      return;
    }

    const token = this.tokenService.generatePasswordResetToken({
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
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

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const payload = this.tokenService.verifyPasswordResetToken(token);

    const user = await this.userService.findByEmail(payload.email);

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    if (!user.password) {
      throw new BadRequestException(
        'This account does not use password login.',
      );
    }

    if (
      payload.tokenVersion !== undefined &&
      payload.tokenVersion !== user.tokenVersion
    ) {
      throw new BadRequestException('Reset token has already been used.');
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);

    if (isSamePassword) {
      throw new BadRequestException(
        'New password must be different from the current password.',
      );
    }

    await this.userService.update(user.id, {
      password: newPassword,
      tokenVersion: user.tokenVersion + 1,
    });

    await this.sessionService.deleteUserSessions(user.id);
  }
}
