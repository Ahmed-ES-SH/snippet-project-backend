import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { DeleteSnippetService } from './delete-snippet.service';
import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
//////////////// Delete Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('DeleteSnippetService', () => {
  let service: DeleteSnippetService;

  const mockSnippetRepository = {
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteSnippetService,
        {
          provide: getRepositoryToken(Snippet),
          useValue: mockSnippetRepository,
        },
      ],
    }).compile();

    service = module.get<DeleteSnippetService>(DeleteSnippetService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// remove /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('remove', () => {
    const snippetId = 'snippet-uuid-1';
    const ownerId = 'user-uuid-1';

    it('should remove an existing snippet', async () => {
      const snippet = { id: snippetId, ownerId, title: 'Test' };
      mockSnippetRepository.findOne.mockResolvedValue(snippet);
      mockSnippetRepository.remove.mockResolvedValue(undefined);

      await service.remove(snippetId, ownerId);

      expect(mockSnippetRepository.remove).toHaveBeenCalledWith(snippet);
    });

    it('should throw NotFoundException when snippet not found', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      await expect(service.remove(snippetId, ownerId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException with correct message', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      await expect(service.remove(snippetId, ownerId)).rejects.toThrow(
        'Snippet not found',
      );
    });

    it('should not call remove when snippet is not found', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      await expect(service.remove(snippetId, ownerId)).rejects.toThrow();

      expect(mockSnippetRepository.remove).not.toHaveBeenCalled();
    });

    it('should query with correct where clause', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(snippetId, ownerId)).rejects.toThrow();

      expect(mockSnippetRepository.findOne).toHaveBeenCalledWith({
        where: { id: snippetId, ownerId },
      });
    });
  });
});
