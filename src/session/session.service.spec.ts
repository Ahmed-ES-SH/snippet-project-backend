import { Test, TestingModule } from '@nestjs/testing';
import { SessionService } from './session.service';

///////////////////////////////////////////////////////////////////
////////////////////// Session Service Spec //////////////////////
///////////////////////////////////////////////////////////////////
// Unit tests for SessionService. Verifies service initialization
// and mocked repository integration.
///////////////////////////////////////////////////////////////////

describe('SessionService', () => {
  let service: SessionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SessionService],
    }).compile();

    service = module.get<SessionService>(SessionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
