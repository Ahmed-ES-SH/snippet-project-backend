import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { CreateSnippetService } from './create-snippet.service';
import { Snippet } from '../entities/snippet.entity';
import { ResolveTagsService } from './resolve-tags.service';
import { CreateSnippetDto } from '../dto/create-snippet.dto';

//////////////////////////////////////////////////////////
//////////////// Create Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('CreateSnippetService', () => {
  let service: CreateSnippetService;

  const mockSnippetRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockResolveTagsService = {
    resolve: jest.fn(),
  };

  const mockManager = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateSnippetService,
        {
          provide: getRepositoryToken(Snippet),
          useValue: mockSnippetRepository,
        },
        {
          provide: ResolveTagsService,
          useValue: mockResolveTagsService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<CreateSnippetService>(CreateSnippetService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// create /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('create', () => {
    const ownerId = 'user-uuid-1';
    const baseDto: CreateSnippetDto = {
      title: 'Test Snippet',
      sourceCode: 'console.log("hello")',
    };

    it('should create a snippet without tags in a transaction', async () => {
      const createdSnippet = {
        id: 'snippet-1',
        ...baseDto,
        ownerId,
        tags: [],
      };
      mockManager.create.mockReturnValue(createdSnippet);
      mockManager.save.mockResolvedValue(createdSnippet);
      mockDataSource.transaction.mockImplementation(
        async (fn: (mgr: typeof mockManager) => Promise<unknown>) =>
          fn(mockManager),
      );

      const result = await service.create(baseDto, ownerId);

      expect(result).toEqual(createdSnippet);
    });

    it('should create a snippet with tags in a transaction', async () => {
      const dtoWithTags: CreateSnippetDto = {
        ...baseDto,
        tags: ['typescript', 'nestjs'],
      };
      const createdSnippet = { id: 'snippet-1', ...dtoWithTags, ownerId };
      const resolvedTags = [
        { id: 'tag-1', name: 'typescript' },
        { id: 'tag-2', name: 'nestjs' },
      ];
      mockManager.create.mockReturnValue(createdSnippet);
      mockManager.save.mockResolvedValue(createdSnippet);
      mockResolveTagsService.resolve.mockResolvedValue(resolvedTags);
      mockDataSource.transaction.mockImplementation(
        async (fn: (mgr: typeof mockManager) => Promise<unknown>) =>
          fn(mockManager),
      );

      const result = await service.create(dtoWithTags, ownerId);

      expect(result.tags).toEqual(resolvedTags);
    });
  });
});
