import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { DashboardService } from './dashboard.service';
import { Snippet } from '../snippet/entities/snippet.entity';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { SnippetVisibilityEnum } from '../snippet/enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
//////////////// Dashboard Service Spec ///////////////////
//////////////////////////////////////////////////////////

describe('DashboardService', () => {
  let service: DashboardService;

  const mockSnippetRepository = {
    count: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };

  beforeEach(async () => {
    mockSnippetRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: getRepositoryToken(Snippet),
          useValue: mockSnippetRepository,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //////////////////////////////////////////////////////////
  ///////////////////// getDashboard //////////////////////
  //////////////////////////////////////////////////////////

  describe('getDashboard', () => {
    const userId = 'user-uuid-1';
    const defaultQuery: DashboardQueryDto = {
      languagesLimit: 10,
      tagsLimit: 10,
      activityLimit: 5,
    };

    it('should return dashboard data with counts, languages, tags, and recent activity', async () => {
      mockSnippetRepository.count
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2);

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([
          { name: 'TypeScript', count: '5' },
          { name: 'JavaScript', count: '3' },
        ])
        .mockResolvedValueOnce([
          { name: 'backend', count: '4' },
          { name: 'api', count: '2' },
        ]);

      mockSnippetRepository.find.mockResolvedValue([
        {
          id: 's1',
          title: 'Snippet 1',
          language: 'TypeScript',
          visibility: SnippetVisibilityEnum.PUBLIC,
          favorite: false,
          updatedAt: new Date('2026-07-18T10:00:00Z'),
          createdAt: new Date('2026-07-18T09:00:00Z'),
        },
      ]);

      const result = await service.getDashboard(userId, defaultQuery);

      expect(result).toEqual({
        counts: {
          total: 10,
          public: 5,
          private: 5,
          favorite: 2,
        },
        languages: [
          { name: 'TypeScript', count: 5 },
          { name: 'JavaScript', count: 3 },
        ],
        tags: [
          { name: 'backend', count: 4 },
          { name: 'api', count: 2 },
        ],
        recentActivity: [
          {
            id: 's1',
            title: 'Snippet 1',
            language: 'TypeScript',
            visibility: SnippetVisibilityEnum.PUBLIC,
            favorite: false,
            updatedAt: new Date('2026-07-18T10:00:00Z'),
            createdAt: new Date('2026-07-18T09:00:00Z'),
          },
        ],
      });
    });

    it('should return zero counts and empty arrays for user with no snippets', async () => {
      mockSnippetRepository.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      mockSnippetRepository.find.mockResolvedValue([]);

      const result = await service.getDashboard(userId, defaultQuery);

      expect(result).toEqual({
        counts: { total: 0, public: 0, private: 0, favorite: 0 },
        languages: [],
        tags: [],
        recentActivity: [],
      });
    });

    it('should respect configurable limits and return correct data shape', async () => {
      const query: DashboardQueryDto = {
        languagesLimit: 5,
        tagsLimit: 3,
        activityLimit: 2,
      };

      mockSnippetRepository.count
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(0);

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([{ name: 'TypeScript', count: '2' }])
        .mockResolvedValueOnce([{ name: 'backend', count: '1' }]);

      mockSnippetRepository.find.mockResolvedValue([
        {
          id: 's1',
          title: 'Snippet 1',
          language: 'TypeScript',
          visibility: SnippetVisibilityEnum.PUBLIC,
          favorite: false,
          updatedAt: new Date('2026-07-18T10:00:00Z'),
          createdAt: new Date('2026-07-18T09:00:00Z'),
        },
      ]);

      const result = await service.getDashboard(userId, query);

      expect(result.counts).toEqual({
        total: 2,
        public: 1,
        private: 1,
        favorite: 0,
      });
      expect(result.languages).toHaveLength(1);
      expect(result.tags).toHaveLength(1);
      expect(result.recentActivity).toHaveLength(1);
    });
  });
});
