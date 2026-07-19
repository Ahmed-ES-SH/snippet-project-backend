import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ExecutionContext, NotFoundException } from '@nestjs/common';

import { SnippetOwnershipGuard } from './snippet-ownership.guard';
import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////// Snippet Ownership Guard Spec ///////////////
//////////////////////////////////////////////////////////

describe('SnippetOwnershipGuard', () => {
  let guard: SnippetOwnershipGuard;

  const mockSnippetRepository = {
    findOne: jest.fn(),
  };

  const createMockExecutionContext = (
    request: Record<string, unknown>,
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SnippetOwnershipGuard,
        {
          provide: getRepositoryToken(Snippet),
          useValue: mockSnippetRepository,
        },
      ],
    }).compile();

    guard = module.get<SnippetOwnershipGuard>(SnippetOwnershipGuard);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ///////////////////// canActivate /////////////////////////
  //////////////////////////////////////////////////////////

  describe('canActivate', () => {
    it('should return true when snippet is found for the user', async () => {
      const snippet = { id: 'snippet-1', ownerId: 'user-1' };
      mockSnippetRepository.findOne.mockResolvedValue(snippet);

      const request = { user: { id: 'user-1' }, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect((request as any).snippet).toEqual(snippet);
    });

    it('should set request.snippet to the found snippet', async () => {
      const snippet = { id: 'snippet-1', ownerId: 'user-1', title: 'Test' };
      mockSnippetRepository.findOne.mockResolvedValue(snippet);

      const request = { user: { id: 'user-1' }, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      await guard.canActivate(context);

      expect((request as any).snippet).toBe(snippet);
    });

    it('should throw NotFoundException when user is missing', async () => {
      const request = { user: undefined, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      await expect(guard.canActivate(context)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when snippet id param is missing', async () => {
      const request = { user: { id: 'user-1' }, params: {} };
      const context = createMockExecutionContext(request);

      await expect(guard.canActivate(context)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when snippet is not found', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      const request = { user: { id: 'user-1' }, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      await expect(guard.canActivate(context)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should query with correct where clause', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(null);

      const request = { user: { id: 'user-1' }, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      await expect(guard.canActivate(context)).rejects.toThrow();

      expect(mockSnippetRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'snippet-1', ownerId: 'user-1' },
      });
    });

    it('should throw NotFoundException when user is null', async () => {
      const request = { user: null, params: { id: 'snippet-1' } };
      const context = createMockExecutionContext(request);

      await expect(guard.canActivate(context)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
