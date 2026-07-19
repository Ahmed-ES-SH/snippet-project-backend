import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';

import { CreateSnippetService } from './create-snippet.service';
import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { CreateSnippetDto } from '../dto/create-snippet.dto';
import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
//////////////// Create Snippet Service Spec //////////////
//////////////////////////////////////////////////////////

describe('CreateSnippetService', () => {
  let service: CreateSnippetService;

  const mockSnippetRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockTagRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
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
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
      ],
    }).compile();

    service = module.get<CreateSnippetService>(CreateSnippetService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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

    it('should create a snippet without tags', async () => {
      const createdSnippet = { id: 'snippet-1', ...baseDto, ownerId, tags: [] };
      mockSnippetRepository.create.mockReturnValue(createdSnippet);
      mockSnippetRepository.save.mockResolvedValue(createdSnippet);

      const result = await service.create(baseDto, ownerId);

      expect(mockSnippetRepository.create).toHaveBeenCalledWith({
        ...baseDto,
        ownerId,
      });
      expect(mockSnippetRepository.save).toHaveBeenCalledWith(createdSnippet);
      expect(result).toEqual(createdSnippet);
      expect(mockTagRepository.findOne).not.toHaveBeenCalled();
    });

    it('should create a snippet with new tags', async () => {
      const dtoWithTags: CreateSnippetDto = {
        ...baseDto,
        tags: ['typescript', 'nestjs'],
      };
      const createdSnippet = { id: 'snippet-1', ...dtoWithTags, ownerId };
      mockSnippetRepository.create.mockReturnValue(createdSnippet);
      mockSnippetRepository.save.mockResolvedValue(createdSnippet);

      const tag1 = { id: 'tag-1', name: 'typescript' };
      const tag2 = { id: 'tag-2', name: 'nestjs' };
      mockTagRepository.findOne.mockResolvedValue(null);
      mockTagRepository.create
        .mockReturnValueOnce(tag1)
        .mockReturnValueOnce(tag2);
      mockTagRepository.save
        .mockResolvedValueOnce(tag1)
        .mockResolvedValueOnce(tag2);

      const result = await service.create(dtoWithTags, ownerId);

      expect(mockTagRepository.findOne).toHaveBeenCalledTimes(2);
      expect(mockTagRepository.create).toHaveBeenCalledTimes(2);
      expect(mockTagRepository.save).toHaveBeenCalledTimes(2);
      expect(result.tags).toEqual([tag1, tag2]);
    });

    it('should create a snippet with existing tags', async () => {
      const dtoWithTags: CreateSnippetDto = {
        ...baseDto,
        tags: ['typescript'],
      };
      const createdSnippet = { id: 'snippet-1', ...dtoWithTags, ownerId };
      mockSnippetRepository.create.mockReturnValue(createdSnippet);
      mockSnippetRepository.save.mockResolvedValue(createdSnippet);

      const existingTag = { id: 'tag-1', name: 'typescript' };
      mockTagRepository.findOne.mockResolvedValue(existingTag);

      const result = await service.create(dtoWithTags, ownerId);

      expect(mockTagRepository.findOne).toHaveBeenCalledWith({
        where: { name: 'typescript' },
      });
      expect(mockTagRepository.create).not.toHaveBeenCalled();
      expect(mockTagRepository.save).not.toHaveBeenCalled();
      expect(result.tags).toEqual([existingTag]);
    });

    it('should deduplicate tag names', async () => {
      const dtoWithTags: CreateSnippetDto = {
        ...baseDto,
        tags: ['typescript', ' typescript ', '  typescript  '],
      };
      const createdSnippet = { id: 'snippet-1', ...dtoWithTags, ownerId };
      mockSnippetRepository.create.mockReturnValue(createdSnippet);
      mockSnippetRepository.save.mockResolvedValue(createdSnippet);

      const existingTag = { id: 'tag-1', name: 'typescript' };
      mockTagRepository.findOne.mockResolvedValue(existingTag);

      await service.create(dtoWithTags, ownerId);

      // After trimming: ['typescript', 'typescript', 'typescript'] → Set has 1 entry
      expect(mockTagRepository.findOne).toHaveBeenCalledTimes(1);
    });

    it('should trim whitespace from tag names', async () => {
      const dtoWithTags: CreateSnippetDto = {
        ...baseDto,
        tags: ['  nestjs  '],
      };
      const createdSnippet = { id: 'snippet-1', ...dtoWithTags, ownerId };
      mockSnippetRepository.create.mockReturnValue(createdSnippet);
      mockSnippetRepository.save.mockResolvedValue(createdSnippet);

      const tag = { id: 'tag-1', name: 'nestjs' };
      mockTagRepository.findOne.mockResolvedValue(tag);

      await service.create(dtoWithTags, ownerId);

      expect(mockTagRepository.findOne).toHaveBeenCalledWith({
        where: { name: 'nestjs' },
      });
    });

    it('should return the saved snippet', async () => {
      const savedSnippet = {
        id: 'snippet-1',
        ...baseDto,
        ownerId,
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockSnippetRepository.create.mockReturnValue(savedSnippet);
      mockSnippetRepository.save.mockResolvedValue(savedSnippet);

      const result = await service.create(baseDto, ownerId);

      expect(result).toEqual(savedSnippet);
    });
  });
});
