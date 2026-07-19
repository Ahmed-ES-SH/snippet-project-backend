import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { FindSnippetService } from './find-snippet.service';
import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
//////////////// Find Snippet Service Spec ////////////////
//////////////////////////////////////////////////////////

describe('FindSnippetService', () => {
  let service: FindSnippetService;

  const mockSnippetRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSnippetService,
        {
          provide: getRepositoryToken(Snippet),
          useValue: mockSnippetRepository,
        },
      ],
    }).compile();

    service = module.get<FindSnippetService>(FindSnippetService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// findOne ////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findOne', () => {
    const snippetId = 'snippet-uuid-1';
    const ownerId = 'user-uuid-1';

    it('should return a snippet when found', async () => {
      const snippet = { id: snippetId, ownerId, title: 'Test' };
      mockSnippetRepository.findOne.mockResolvedValue(snippet);

      const result = await service.findOne(snippetId, ownerId);

      expect(result).toEqual(snippet);
      expect(mockSnippetRepository.findOne).toHaveBeenCalledWith({
        where: { id: snippetId, ownerId },
        relations: ['tags'],
      });
    });

    it('should throw NotFoundException when snippet not found', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      await expect(service.findOne(snippetId, ownerId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException with correct message', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      await expect(service.findOne(snippetId, ownerId)).rejects.toThrow(
        'Snippet not found',
      );
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////////// findAll /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findAll', () => {
    const ownerId = 'user-uuid-1';

    it('should return an array of snippets', async () => {
      const snippets = [
        { id: 's1', ownerId, title: 'First' },
        { id: 's2', ownerId, title: 'Second' },
      ];
      mockSnippetRepository.find.mockResolvedValue(snippets);

      const result = await service.findAll(ownerId);

      expect(result).toEqual(snippets);
    });

    it('should return an empty array when no snippets exist', async () => {
      mockSnippetRepository.find.mockResolvedValue([]);

      const result = await service.findAll(ownerId);

      expect(result).toEqual([]);
    });

    it('should query with correct options', async () => {
      mockSnippetRepository.find.mockResolvedValue([]);

      await service.findAll(ownerId);

      expect(mockSnippetRepository.find).toHaveBeenCalledWith({
        where: { ownerId },
        relations: ['tags'],
        order: { createdAt: 'DESC' },
      });
    });
  });
});
