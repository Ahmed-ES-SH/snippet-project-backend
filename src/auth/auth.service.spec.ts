import { Test, TestingModule } from '@nestjs/testing';

import { AuthService } from './auth.service';

import { LoginService } from './services/login.service';
import { RegisterService } from './services/register.service';
import { PasswordResetService } from './services/password-reset.service';
import { EmailVerificationService } from './services/email-verification.service';
import { TokenService } from './services/token.service';
import { SessionService } from '../session/session.service';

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
          },
        },
        {
          provide: TokenService,
          useValue: {
            verifyRefreshToken: jest.fn(),
            generateTokens: jest.fn(),
          },
        },
        {
          provide: SessionService,
          useValue: {
            create: jest.fn(),
            findByRefreshToken: jest.fn(),
            findUserSessions: jest.fn(),
            delete: jest.fn(),
            deleteAll: jest.fn(),
            deleteUserSessions: jest.fn(),
            deleteOldestSession: jest.fn(),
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
