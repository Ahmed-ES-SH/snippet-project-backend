import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {}

  //////////////////////////////////////////////////////////
  //////////////////// Send Email ///////////////////////////
  //////////////////////////////////////////////////////////

  private async send(
    to: string,
    subject: string,
    template: string,
    context: Record<string, unknown>,
  ): Promise<void> {
    await this.mailerService.sendMail({
      to,
      from: this.configService.getOrThrow<string>('MAIL_FROM'),
      subject,
      template,
      context,
    });
  }

  //////////////////////////////////////////////////////////
  /////////////// Verification Email ///////////////////////
  //////////////////////////////////////////////////////////

  async sendVerificationEmail(
    email: string,
    firstName: string,
    verificationUrl: string,
  ): Promise<void> {
    await this.send(email, 'Verify your email address', 'verify-email', {
      firstName,
      verificationUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ///////////////// Password Reset //////////////////////////
  //////////////////////////////////////////////////////////

  async sendPasswordResetEmail(
    email: string,
    firstName: string,
    resetUrl: string,
  ): Promise<void> {
    await this.send(email, 'Reset your password', 'reset-password', {
      firstName,
      resetUrl,
    });
  }

  //////////////////////////////////////////////////////////
  ////////////////////// Welcome ////////////////////////////
  //////////////////////////////////////////////////////////

  async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    await this.send(email, 'Welcome!', 'welcome', {
      firstName,
    });
  }
}
