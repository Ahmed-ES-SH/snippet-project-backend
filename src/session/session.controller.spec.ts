import { Test, TestingModule } from '@nestjs/testing';

import { SessionController } from './session.controller';
import { SessionService } from './session.service';

///////////////////////////////////////////////////////////////////
////////////////////// Session Controller Spec ///////////////////
///////////////////////////////////////////////////////////////////

describe('SessionController', () => {
  let controller: SessionController;

  const mockSessionService = {
    create: jest.fn(),
    findByRefreshToken: jest.fn(),
    findUserSessions: jest.fn(),
    delete: jest.fn(),
    deleteAll: jest.fn(),
    deleteUserSessions: jest.fn(),
    deleteOldestSession: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SessionController],
      providers: [
        {
          provide: SessionService,
          useValue: mockSessionService,
        },
      ],
    }).compile();

    controller = module.get<SessionController>(SessionController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
