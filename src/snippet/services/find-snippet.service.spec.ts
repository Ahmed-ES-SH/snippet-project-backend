import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { FindSnippetService } from './find-snippet.service';
import { Snippet } from '../entities/snippet.entity';
import { FindSnippetsQueryDto } from '../dto/find-snippets-query.dto';

//////////////////////////////////////////////////////////
////////////////// Find Snippet Service Spec ////////////////
//////////////////////////////////////////////////////////

describe('FindSnippetService', () => {
  let service: FindSnippetService;

  const mockSnippetRepository = {
    findAndCount: jest.fn(),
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

  //////////////////////////////////////////////////////////
  ///////////////////// findAll /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findAll', () => {
    const ownerId = 'user-uuid-1';
    const defaultQuery: FindSnippetsQueryDto = {
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    };

    it('should return paginated snippets', async () => {
      const snippets = [
        { id: 's1', ownerId, title: 'First' },
        { id: 's2', ownerId, title: 'Second' },
      ];
      mockSnippetRepository.findAndCount.mockResolvedValue([snippets, 2]);

      const result = await service.findAll(ownerId, defaultQuery);

      expect(result.data).toEqual(snippets);
      expect(result.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
    });

    it('should return empty data when no snippets exist', async () => {
      mockSnippetRepository.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll(ownerId, defaultQuery);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
      expect(result.meta.totalPages).toBe(0);
    });

    it('should calculate correct totalPages', async () => {
      mockSnippetRepository.findAndCount.mockResolvedValue([[], 55]);

      const result = await service.findAll(ownerId, {
        ...defaultQuery,
        limit: 20,
      });

      expect(result.meta.totalPages).toBe(3);
    });

    it('should use correct skip/take for pagination', async () => {
      mockSnippetRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll(ownerId, {
        ...defaultQuery,
        page: 3,
        limit: 10,
      });

      expect(mockSnippetRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 20,
          take: 10,
        }),
      );
    });

    it('should use custom sort options', async () => {
      mockSnippetRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll(ownerId, {
        ...defaultQuery,
        sortBy: 'title',
        sortOrder: 'ASC',
      });

      expect(mockSnippetRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          order: { title: 'ASC' },
        }),
      );
    });
  });
});
