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

    it('should return paginated snippets with all six meta fields', async () => {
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
        hasNextPage: false,
        hasPreviousPage: false,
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

    //////////////////////////////////////////////////////////
    ///////////////// Pagination meta edge cases //////////////
    //////////////////////////////////////////////////////////

    describe('pagination meta booleans', () => {
      it.each([
        {
          label: 'total=0',
          total: 0,
          page: 1,
          limit: 20,
          expected: {
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
        {
          label: 'total=20/limit=20 (single full page)',
          total: 20,
          page: 1,
          limit: 20,
          expected: {
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        },
        {
          label: 'total=45/limit=20/page=1 (first of three)',
          total: 45,
          page: 1,
          limit: 20,
          expected: {
            totalPages: 3,
            hasNextPage: true,
            hasPreviousPage: false,
          },
        },
        {
          label: 'total=45/limit=20/page=3 (last of three)',
          total: 45,
          page: 3,
          limit: 20,
          expected: {
            totalPages: 3,
            hasNextPage: false,
            hasPreviousPage: true,
          },
        },
        {
          label: 'total=45/limit=20/page=99 (out-of-range)',
          total: 45,
          page: 99,
          limit: 20,
          expected: {
            totalPages: 3,
            hasNextPage: false,
            hasPreviousPage: true,
          },
        },
      ])('$label', async ({ total, page, limit, expected }) => {
        mockSnippetRepository.findAndCount.mockResolvedValue([[], total]);

        const result = await service.findAll(ownerId, {
          ...defaultQuery,
          page,
          limit,
        });

        expect(result.meta.page).toBe(page);
        expect(result.meta.limit).toBe(limit);
        expect(result.meta.total).toBe(total);
        expect(result.meta.totalPages).toBe(expected.totalPages);
        expect(result.meta.hasNextPage).toBe(expected.hasNextPage);
        expect(result.meta.hasPreviousPage).toBe(expected.hasPreviousPage);
      });
    });

    //////////////////////////////////////////////////////////
    ///////////////// Skip/take math /////////////////////////
    //////////////////////////////////////////////////////////

    it.each([
      {
        label: 'page=1/limit=20',
        page: 1,
        limit: 20,
        expectedSkip: 0,
        expectedTake: 20,
      },
      {
        label: 'page=2/limit=5',
        page: 2,
        limit: 5,
        expectedSkip: 5,
        expectedTake: 5,
      },
      {
        label: 'page=3/limit=10',
        page: 3,
        limit: 10,
        expectedSkip: 20,
        expectedTake: 10,
      },
    ])(
      '$label → skip=$expectedSkip, take=$expectedTake',
      async ({ page, limit, expectedSkip, expectedTake }) => {
        mockSnippetRepository.findAndCount.mockResolvedValue([[], 0]);

        await service.findAll(ownerId, {
          ...defaultQuery,
          page,
          limit,
        });

        expect(mockSnippetRepository.findAndCount).toHaveBeenCalledWith(
          expect.objectContaining({
            skip: expectedSkip,
            take: expectedTake,
          }),
        );
      },
    );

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

    //////////////////////////////////////////////////////////
    ///////////////// Search/filter/sort composition //////////
    //////////////////////////////////////////////////////////

    describe('search/filter/sort composition', () => {
      it('should compose sort + pagination correctly', async () => {
        const snippets = [
          { id: 's1', title: 'Alpha' },
          { id: 's2', title: 'Beta' },
        ];
        mockSnippetRepository.findAndCount.mockResolvedValue([snippets, 25]);

        const result = await service.findAll(ownerId, {
          ...defaultQuery,
          page: 2,
          limit: 10,
          sortBy: 'title',
          sortOrder: 'ASC',
        });

        expect(mockSnippetRepository.findAndCount).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { ownerId },
            order: { title: 'ASC' },
            skip: 10,
            take: 10,
          }),
        );
        expect(result.data).toEqual(snippets);
        expect(result.meta.total).toBe(25);
        expect(result.meta.totalPages).toBe(3);
        expect(result.meta.hasNextPage).toBe(true);
        expect(result.meta.hasPreviousPage).toBe(true);
      });

      it('should return accurate meta.total for filtered set', async () => {
        mockSnippetRepository.findAndCount.mockResolvedValue([[], 7]);

        const result = await service.findAll(ownerId, {
          ...defaultQuery,
          page: 1,
          limit: 20,
        });

        expect(result.meta.total).toBe(7);
        expect(result.meta.totalPages).toBe(1);
        expect(result.meta.hasNextPage).toBe(false);
      });

      it('should scope results to ownerId', async () => {
        mockSnippetRepository.findAndCount.mockResolvedValue([[], 0]);

        await service.findAll(ownerId, defaultQuery);

        expect(mockSnippetRepository.findAndCount).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { ownerId },
          }),
        );
      });
    });
  });
});
