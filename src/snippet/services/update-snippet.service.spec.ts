import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { UpdateSnippetService } from './update-snippet.service';
import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';
import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
//////////////// Update Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('UpdateSnippetService', () => {
  let service: UpdateSnippetService;

  const mockSnippetRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockTagRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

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
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
      ],
    }).compile();

    service = module.get<UpdateSnippetService>(UpdateSnippetService);

    // Default: findOne returns existing snippet (deep clone to avoid mutation)
    mockSnippetRepository.findOne.mockImplementation(() =>
      Promise.resolve(JSON.parse(JSON.stringify(existingSnippet))),
    );
    mockSnippetRepository.save.mockImplementation((s) => Promise.resolve(s));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// update /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('update', () => {
    const snippetId = 'snippet-1';
    const ownerId = 'user-1';

    it('should update snippet fields without tags', async () => {
      const dto: UpdateSnippetDto = { title: 'Updated Title' };

      const result = await service.update(snippetId, ownerId, dto);

      expect(result.title).toBe('Updated Title');
      expect(mockSnippetRepository.save).toHaveBeenCalled();
      expect(mockTagRepository.findOne).not.toHaveBeenCalled();
    });

    it('should update tags when tags key is provided', async () => {
      const dto: UpdateSnippetDto = { tags: ['new-tag'] };
      const newTag = { id: 'tag-new', name: 'new-tag' };
      mockTagRepository.findOne.mockResolvedValue(null);
      mockTagRepository.create.mockReturnValue(newTag);
      mockTagRepository.save.mockResolvedValue(newTag);

      const result = await service.update(snippetId, ownerId, dto);

      expect(result.tags).toEqual([newTag]);
      expect(mockTagRepository.findOne).toHaveBeenCalled();
    });

    it('should clear tags when empty array provided', async () => {
      const dto: UpdateSnippetDto = { tags: [] };

      const result = await service.update(snippetId, ownerId, dto);

      expect(result.tags).toEqual([]);
    });

    it('should preserve existing tags when tags key is omitted', async () => {
      const dto: UpdateSnippetDto = { title: 'New Title' };

      const result = await service.update(snippetId, ownerId, dto);

      expect(result.tags).toEqual(existingSnippet.tags);
      expect(mockTagRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when snippet not found', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      const dto: UpdateSnippetDto = { title: 'Updated' };

      await expect(
        service.update(snippetId, ownerId, dto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException with correct message', async () => {
      mockSnippetRepository.findOne.mockResolvedValue(undefined);

      const dto: UpdateSnippetDto = { title: 'Updated' };

      await expect(
        service.update(snippetId, ownerId, dto),
      ).rejects.toThrow('Snippet not found');
    });

    it('should update multiple fields at once', async () => {
      const dto: UpdateSnippetDto = {
        title: 'New Title',
        language: 'python',
        visibility: SnippetVisibilityEnum.PUBLIC,
      };

      const result = await service.update(snippetId, ownerId, dto);

      expect(result.title).toBe('New Title');
      expect(result.language).toBe('python');
      expect(result.visibility).toBe(SnippetVisibilityEnum.PUBLIC);
    });

    it('should resolve new and existing tags in same request', async () => {
      const dto: UpdateSnippetDto = { tags: ['existing', 'brand-new'] };

      const existingTag = { id: 'tag-1', name: 'existing' };
      const newTag = { id: 'tag-new', name: 'brand-new' };

      mockTagRepository.findOne
        .mockResolvedValueOnce(existingTag)
        .mockResolvedValueOnce(null);
      mockTagRepository.create.mockReturnValue(newTag);
      mockTagRepository.save.mockResolvedValue(newTag);

      const result = await service.update(snippetId, ownerId, dto);

      expect(mockTagRepository.create).toHaveBeenCalledTimes(1);
      expect(mockTagRepository.save).toHaveBeenCalledTimes(1);
      expect(result.tags).toEqual([existingTag, newTag]);
    });

    it('should query snippet with correct options', async () => {
      const dto: UpdateSnippetDto = { title: 'Updated' };

      await service.update(snippetId, ownerId, dto);

      expect(mockSnippetRepository.findOne).toHaveBeenCalledWith({
        where: { id: snippetId, ownerId },
        relations: ['tags'],
      });
    });
  });
});
