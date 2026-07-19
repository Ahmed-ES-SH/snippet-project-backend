import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { UpdateSnippetService } from './update-snippet.service';
import { Snippet } from '../entities/snippet.entity';
import { ResolveTagsService } from './resolve-tags.service';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';
import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
////////////////// Update Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('UpdateSnippetService', () => {
  let service: UpdateSnippetService;

  const mockSnippetRepository = { save: jest.fn() };
  const mockResolveTagsService = { resolve: jest.fn() };

  const mockManager = { save: jest.fn() };
  const mockDataSource = { transaction: jest.fn() };

  const existingSnippet = {
    id: 'snippet-1',
    ownerId: 'user-1',
    title: 'Original Title',
    sourceCode: 'original code',
    description: 'original desc',
    language: 'typescript',
    visibility: SnippetVisibilityEnum.PRIVATE,
    favorite: false,
    tags: [{ id: 'tag-1', name: 'existing-tag' }],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateSnippetService,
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

    service = module.get<UpdateSnippetService>(UpdateSnippetService);

    mockManager.save.mockImplementation((s) => Promise.resolve(s));
    mockDataSource.transaction.mockImplementation(
      async (fn: (mgr: typeof mockManager) => Promise<Snippet>) =>
        fn(mockManager),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// update /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('update', () => {
    it('should update snippet fields without tags', async () => {
      const dto: UpdateSnippetDto = { title: 'Updated Title' };
      const snippet = JSON.parse(JSON.stringify(existingSnippet)) as Snippet;

      const result = await service.update(dto, snippet);

      expect(result.title).toBe('Updated Title');
    });

    it('should update tags in a transaction', async () => {
      const dto: UpdateSnippetDto = { tags: ['new-tag'] };
      const snippet = JSON.parse(JSON.stringify(existingSnippet)) as Snippet;
      const resolvedTags = [{ id: 'tag-new', name: 'new-tag' }];
      mockResolveTagsService.resolve.mockResolvedValue(resolvedTags);

      const result = await service.update(dto, snippet);

      expect(result.tags).toEqual(resolvedTags);
    });

    it('should clear tags when empty array provided', async () => {
      const dto: UpdateSnippetDto = { tags: [] };
      const snippet = JSON.parse(JSON.stringify(existingSnippet)) as Snippet;
      mockResolveTagsService.resolve.mockResolvedValue([]);

      const result = await service.update(dto, snippet);

      expect(result.tags).toEqual([]);
    });

    it('should preserve existing tags when tags key is omitted', async () => {
      const dto: UpdateSnippetDto = { title: 'New Title' };
      const snippet = JSON.parse(JSON.stringify(existingSnippet)) as Snippet;

      const result = await service.update(dto, snippet);

      expect(result.tags).toEqual(existingSnippet.tags);
    });
  });
});
