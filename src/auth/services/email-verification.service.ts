import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JsonWebTokenError, TokenExpiredError } from '@nestjs/jwt';
import { MailService } from '../../mail/mail.service';
import { User } from '../../user/entities/user.entity';
import { UserService } from '../../user/user.service';
import { JwtPayload, TokenService } from './token.service';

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
    const verificationUrl = `${frontendURL}/verify-email?token=${token}&email=${user.email}`;

    await this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationUrl,
    );
  }

  //////////////////////////////////////////////////////////
  ///////////// Resend Verification Email //////////////////
  //////////////////////////////////////////////////////////

  async resendVerificationEmail(
    email: string,
  ): Promise<{ statusCode: number; message: string; code: string }> {
    const user = await this.userService.findByEmail(email);

    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        message: 'User not found.',
        code: 'USER_NOT_FOUND',
      });
    }

    if (user.emailVerified) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Email is already verified.',
        code: 'EMAIL_ALREADY_VERIFIED',
      });
    }

    await this.sendVerificationEmail(user);

    return {
      statusCode: 200,
      message: 'Verification email has been sent.',
      code: 'RESEND_VERIFICATION_SUCCESS',
    };
  }

  //////////////////////////////////////////////////////////
  //////////////////// Verify Email ////////////////////////
  //////////////////////////////////////////////////////////

  async verifyEmail(token: string) {
    let payload: JwtPayload;

    try {
      payload = this.tokenService.verifyEmailVerificationToken(token);
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Verification token has expired.',
          code: 'EXPIRED_VERIFICATION_TOKEN',
        });
      }

      if (error instanceof JsonWebTokenError) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Invalid verification token.',
          code: 'INVALID_VERIFICATION_TOKEN',
        });
      }

      throw error;
    }

    const user = await this.userService.findOne(payload.sub);

    if (!user) {
      throw new NotFoundException({
        statusCode: 404,
        message: 'User not found.',
        code: 'USER_NOT_FOUND',
      });
    }

    if (user.emailVerified) {
      return {
        statusCode: 200,
        message: 'Email already verified.',
        code: 'EMAIL_ALREADY_VERIFIED',
      };
    }

    await this.userService.update(user.id, {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    });

    return {
      statusCode: 200,
      message: 'Email verified successfully.',
      code: 'VERIFY_EMAIL_SUCCESS',
    };
  }
}
