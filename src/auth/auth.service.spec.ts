import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from './auth.service';

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { LogoutService } from './services/logout.service';
import { TokenRefreshService } from './services/token-refresh.service';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Service Spec /////////////////////////
///////////////////////////////////////////////////////////////////

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: LoginService,
          useValue: {
            login: jest.fn(),
          },
        },
        {
          provide: RegisterService,
          useValue: {
            register: jest.fn(),
          },
        },
        {
          provide: PasswordResetService,
          useValue: {
            sendResetEmail: jest.fn(),
            resetPassword: jest.fn(),
          },
        },
        {
          provide: EmailVerificationService,
          useValue: {
            verifyEmail: jest.fn(),
            resendVerificationEmail: jest.fn(),
          },
        },
        {
          provide: LogoutService,
          useValue: {
            logout: jest.fn(),
          },
        },
        {
          provide: TokenRefreshService,
          useValue: {
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
