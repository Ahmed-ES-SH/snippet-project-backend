import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { DeleteSnippetService } from './delete-snippet.service';
import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////////// Delete Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('DeleteSnippetService', () => {
  let service: DeleteSnippetService;

  const mockSnippetRepository = {
    delete: jest.fn(),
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

  //////////////////////////////////////////////////////////
  ////////////////////// remove /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('remove', () => {
    const snippet = { id: 'snippet-uuid-1', ownerId: 'user-uuid-1' } as Snippet;

    it('should delete an existing snippet', async () => {
      mockSnippetRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove(snippet);

      expect(mockSnippetRepository.delete).toHaveBeenCalledWith({
        id: snippet.id,
        ownerId: snippet.ownerId,
      });
    });

    it('should throw NotFoundException when snippet not found', async () => {
      mockSnippetRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(snippet)).rejects.toThrow(NotFoundException);
    });
  });
});
