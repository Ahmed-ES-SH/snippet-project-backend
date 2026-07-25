import { Test, TestingModule } from '@nestjs/testing';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { SnippetVisibilityEnum } from '../snippet/enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
//////////////// Dashboard Controller Spec ////////////////
//////////////////////////////////////////////////////////

describe('DashboardController', () => {
  let controller: DashboardController;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let service: DashboardService;

  const mockDashboardService = {
    getDashboard: jest.fn(),
  };

  const mockDashboardResponse: DashboardResponseDto = {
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: mockDashboardService,
        },
      ],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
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

    it('should return dashboard data for authenticated user', async () => {
      mockDashboardService.getDashboard.mockResolvedValue(
        mockDashboardResponse,
      );

      const result = await controller.getDashboard(userId, defaultQuery);

      expect(result).toEqual(mockDashboardResponse);
      expect(mockDashboardService.getDashboard).toHaveBeenCalledWith(
        userId,
        defaultQuery,
      );
    });

    it('should return 200 with all fields for authenticated user', async () => {
      mockDashboardService.getDashboard.mockResolvedValue(
        mockDashboardResponse,
      );

      const result = await controller.getDashboard(userId, defaultQuery);

      expect(result).toHaveProperty('counts');
      expect(result).toHaveProperty('languages');
      expect(result).toHaveProperty('tags');
      expect(result).toHaveProperty('recentActivity');
      expect(result.counts).toHaveProperty('total');
      expect(result.counts).toHaveProperty('public');
      expect(result.counts).toHaveProperty('private');
      expect(result.counts).toHaveProperty('favorite');
    });

    it('should return 200 with zero counts and empty arrays for user with no snippets', async () => {
      const emptyResponse: DashboardResponseDto = {
        counts: { total: 0, public: 0, private: 0, favorite: 0 },
        languages: [],
        tags: [],
        recentActivity: [],
      };
      mockDashboardService.getDashboard.mockResolvedValue(emptyResponse);

      const result = await controller.getDashboard(userId, defaultQuery);

      expect(result).toEqual(emptyResponse);
      expect(result.counts.total).toBe(0);
      expect(result.languages).toEqual([]);
      expect(result.tags).toEqual([]);
      expect(result.recentActivity).toEqual([]);
    });

    it('should pass query parameters to service', async () => {
      const customQuery: DashboardQueryDto = {
        languagesLimit: 5,
        tagsLimit: 3,
        activityLimit: 2,
      };
      mockDashboardService.getDashboard.mockResolvedValue(
        mockDashboardResponse,
      );

      await controller.getDashboard(userId, customQuery);

      expect(mockDashboardService.getDashboard).toHaveBeenCalledWith(
        userId,
        customQuery,
      );
    });

    it('should extract userId from CurrentUser decorator', async () => {
      mockDashboardService.getDashboard.mockResolvedValue(
        mockDashboardResponse,
      );

      await controller.getDashboard(userId, defaultQuery);

      expect(mockDashboardService.getDashboard).toHaveBeenCalledWith(
        userId,
        expect.any(Object),
      );
    });

    it('should have correct response shape matching DashboardResponseDto', async () => {
      mockDashboardService.getDashboard.mockResolvedValue(
        mockDashboardResponse,
      );

      const result = await controller.getDashboard(userId, defaultQuery);

      expect(result).toEqual(
        expect.objectContaining({
          counts: expect.objectContaining({
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            total: expect.any(Number),
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            public: expect.any(Number),
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            private: expect.any(Number),
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            favorite: expect.any(Number),
          }),
          languages: expect.arrayContaining([
            expect.objectContaining({
              name: expect.any(String),
              count: expect.any(Number),
            }),
          ]),
          tags: expect.arrayContaining([
            expect.objectContaining({
              name: expect.any(String),
              count: expect.any(Number),
            }),
          ]),
          recentActivity: expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              title: expect.any(String),
              visibility: expect.any(String),
              favorite: expect.any(Boolean),
              updatedAt: expect.any(Date),
              createdAt: expect.any(Date),
            }),
          ]),
        }),
      );
    });
  });
});
