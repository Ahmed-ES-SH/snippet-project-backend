import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, EntityManager } from 'typeorm';

import { ResolveTagsService } from './resolve-tags.service';
import { Tag } from '../entities/tag.entity';

//////////////////////////////////////////////////////////
//////////////// Resolve Tags Service Spec //////////////////
//////////////////////////////////////////////////////////

describe('ResolveTagsService', () => {
  let service: ResolveTagsService;

  const mockQueryBuilder = {
    insert: jest.fn().mockReturnThis(),
    into: jest.fn().mockReturnThis(),
    values: jest.fn().mockReturnThis(),
    orIgnore: jest.fn().mockReturnThis(),
    execute: jest.fn().mockResolvedValue(undefined),
  };

  const mockTagRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResolveTagsService,
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
      ],
    }).compile();

    service = module.get<ResolveTagsService>(ResolveTagsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// resolve ////////////////////////////
  //////////////////////////////////////////////////////////

  describe('resolve', () => {
    it('should return empty array for empty input', async () => {
      const result = await service.resolve([]);

      expect(result).toEqual([]);
      expect(mockTagRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should return empty array for whitespace-only names', async () => {
      const result = await service.resolve(['  ', '   ']);

      expect(result).toEqual([]);
    });

    it('should normalize tag names to lowercase and trim', async () => {
      const tags = [{ id: 'tag-1', name: 'typescript' }];
      mockTagRepository.find.mockResolvedValue(tags);

      await service.resolve(['  TypeScript  ', 'TYPESCRIPT']);

      expect(mockQueryBuilder.values).toHaveBeenCalledWith([
        { name: 'typescript' },
      ]);
    });

    it('should deduplicate tag names after normalization', async () => {
      const tags = [{ id: 'tag-1', name: 'javascript' }];
      mockTagRepository.find.mockResolvedValue(tags);

      await service.resolve(['JavaScript', 'javascript', ' JAVASCRIPT ']);

      expect(mockQueryBuilder.values).toHaveBeenCalledWith([
        { name: 'javascript' },
      ]);
    });

    it('should use orIgnore for race-safe insert', async () => {
      const tags = [{ id: 'tag-1', name: 'python' }];
      mockTagRepository.find.mockResolvedValue(tags);

      await service.resolve(['python']);

      expect(mockQueryBuilder.orIgnore).toHaveBeenCalled();
    });

    it('should fetch and return resolved tags after insert', async () => {
      const tags = [
        { id: 'tag-1', name: 'python' },
        { id: 'tag-2', name: 'django' },
      ];
      mockTagRepository.find.mockResolvedValue(tags);

      const result = await service.resolve(['python', 'django']);

      expect(mockTagRepository.find).toHaveBeenCalledWith({
        where: { name: In(['python', 'django']) },
      });
      expect(result).toEqual(tags);
    });

    it('should filter out empty strings after normalization', async () => {
      const tags = [{ id: 'tag-1', name: 'go' }];
      mockTagRepository.find.mockResolvedValue(tags);

      await service.resolve(['', '  ', 'go']);

      expect(mockQueryBuilder.values).toHaveBeenCalledWith([{ name: 'go' }]);
    });

    it('should use manager repository when provided', async () => {
      const mockManagerRepo = {
        createQueryBuilder: jest.fn().mockReturnValue({
          insert: jest.fn().mockReturnThis(),
          into: jest.fn().mockReturnThis(),
          values: jest.fn().mockReturnThis(),
          orIgnore: jest.fn().mockReturnThis(),
          execute: jest.fn().mockResolvedValue(undefined),
        }),
        find: jest.fn().mockResolvedValue([{ id: 'tag-1', name: 'rust' }]),
      };
      const mockManager = {
        getRepository: jest.fn().mockReturnValue(mockManagerRepo),
      } as unknown as EntityManager;

      const result = await service.resolve(['rust'], mockManager);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(mockManager.getRepository).toHaveBeenCalledWith(Tag);
      expect(result).toEqual([{ id: 'tag-1', name: 'rust' }]);
    });
  });
});
