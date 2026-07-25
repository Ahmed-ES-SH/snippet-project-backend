import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Module ///////////////////////////////
///////////////////////////////////////////////////////////////////
// Central authentication module that handles user registration,
// login, logout, token refresh, OAuth, and password reset.
// Exports AuthService and TokenService for use in other modules.
///////////////////////////////////////////////////////////////////
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JWT_MODULE_CONFIG } from 'config/jwt-auth.config';
import { SessionModule } from '../session/session.module';
import { UserModule } from '../user/user.module';
import { MailModule } from '../mail/mail.module';
import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { TokenService } from './services/token.service';
import { EmailVerificationService } from './services/email-verification.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { GithubStrategy } from './strategies/github.strategy';
import { PasswordResetService } from './services/password-reset.service';
import { OAuthService } from './services/oauth.service';
import { LogoutService } from './services/logout.service';
import { TokenRefreshService } from './services/token-refresh.service';
import { RolesGuard } from './guards/roles.guard';
import { CsrfGuard } from './guards/csrf.guard';

@Module({
  imports: [
    JwtModule.registerAsync(JWT_MODULE_CONFIG),
    UserModule,
    PassportModule,
    SessionModule,
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginService,
    RegisterService,
    TokenService,
    EmailVerificationService,
    PasswordResetService,
    OAuthService,
    LogoutService,
    TokenRefreshService,

    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    GithubStrategy,

    CsrfGuard,

    RolesGuard,
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
