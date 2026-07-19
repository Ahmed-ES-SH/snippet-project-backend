import { Test, TestingModule } from '@nestjs/testing';

import { SnippetController } from './snippet.controller';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { SnippetVisibilityEnum } from './enums/snippet-visibility.enum';

//////////////////////////////////////////////////////////
//////////////// Snippet Controller Spec //////////////////
//////////////////////////////////////////////////////////

describe('SnippetController', () => {
  let controller: SnippetController;

  const mockCreateSnippetService = {
    create: jest.fn(),
  };

  const mockFindSnippetService = {
    findOne: jest.fn(),
    findAll: jest.fn(),
  };

  const mockUpdateSnippetService = {
    update: jest.fn(),
  };

  const mockDeleteSnippetService = {
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SnippetController],
      providers: [
        { provide: CreateSnippetService, useValue: mockCreateSnippetService },
        { provide: FindSnippetService, useValue: mockFindSnippetService },
        { provide: UpdateSnippetService, useValue: mockUpdateSnippetService },
        { provide: DeleteSnippetService, useValue: mockDeleteSnippetService },
      ],
    }).compile();

    controller = module.get<SnippetController>(SnippetController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// create /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('create', () => {
    it('should call createSnippetService.create with dto and userId', async () => {
      const dto: CreateSnippetDto = {
        title: 'Test',
        sourceCode: 'console.log("test")',
      };
      const userId = 'user-1';
      const expected = { id: 'snippet-1', ...dto, ownerId: userId };
      mockCreateSnippetService.create.mockResolvedValue(expected);

      const result = await controller.create(dto, userId);

      expect(mockCreateSnippetService.create).toHaveBeenCalledWith(
        dto,
        userId,
      );
      expect(result).toEqual(expected);
    });

    it('should pass tags in dto to the service', async () => {
      const dto: CreateSnippetDto = {
        title: 'Test',
        sourceCode: 'code',
        tags: ['typescript'],
      };
      const userId = 'user-1';
      mockCreateSnippetService.create.mockResolvedValue({
        id: 's1',
        tags: [],
      });

      await controller.create(dto, userId);

      expect(mockCreateSnippetService.create).toHaveBeenCalledWith(
        dto,
        userId,
      );
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////////// findAll /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findAll', () => {
    it('should call findSnippetService.findAll with userId', async () => {
      const userId = 'user-1';
      const snippets = [
        { id: 's1', title: 'First' },
        { id: 's2', title: 'Second' },
      ];
      mockFindSnippetService.findAll.mockResolvedValue(snippets);

      const result = await controller.findAll(userId);

      expect(mockFindSnippetService.findAll).toHaveBeenCalledWith(userId);
      expect(result).toEqual(snippets);
    });

    it('should return empty array when no snippets exist', async () => {
      mockFindSnippetService.findAll.mockResolvedValue([]);

      const result = await controller.findAll('user-1');

      expect(result).toEqual([]);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////////// findOne /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findOne', () => {
    it('should call findSnippetService.findOne with id and userId', async () => {
      const id = 'snippet-1';
      const userId = 'user-1';
      const snippet = { id, title: 'Test', ownerId: userId };
      mockFindSnippetService.findOne.mockResolvedValue(snippet);

      const result = await controller.findOne(id, userId);

      expect(mockFindSnippetService.findOne).toHaveBeenCalledWith(id, userId);
      expect(result).toEqual(snippet);
    });
  });

  //////////////////////////////////////////////////////////
  ////////////////////// update /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('update', () => {
    it('should call updateSnippetService.update with id, userId, and dto', async () => {
      const id = 'snippet-1';
      const userId = 'user-1';
      const dto: UpdateSnippetDto = { title: 'Updated Title' };
      const expected = { id, ...dto, ownerId: userId };
      mockUpdateSnippetService.update.mockResolvedValue(expected);

      const result = await controller.update(id, dto, userId);

      expect(mockUpdateSnippetService.update).toHaveBeenCalledWith(
        id,
        userId,
        dto,
      );
      expect(result).toEqual(expected);
    });

    it('should pass full dto including tags to the service', async () => {
      const id = 'snippet-1';
      const userId = 'user-1';
      const dto: UpdateSnippetDto = {
        title: 'Updated',
        tags: ['new-tag'],
        visibility: SnippetVisibilityEnum.PUBLIC,
      };
      mockUpdateSnippetService.update.mockResolvedValue({ id, ...dto });

      const result = await controller.update(id, dto, userId);

      expect(mockUpdateSnippetService.update).toHaveBeenCalledWith(
        id,
        userId,
        dto,
      );
    });
  });

  //////////////////////////////////////////////////////////
  ////////////////////// remove /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('remove', () => {
    it('should call deleteSnippetService.remove and return success message', async () => {
      const id = 'snippet-1';
      const userId = 'user-1';
      mockDeleteSnippetService.remove.mockResolvedValue(undefined);

      const result = await controller.remove(id, userId);

      expect(mockDeleteSnippetService.remove).toHaveBeenCalledWith(id, userId);
      expect(result).toEqual({ message: 'Snippet deleted successfully' });
    });

    it('should propagate error from deleteSnippetService', async () => {
      mockDeleteSnippetService.remove.mockRejectedValue(
        new Error('Snippet not found'),
      );

      await expect(controller.remove('s1', 'user-1')).rejects.toThrow(
        'Snippet not found',
      );
    });
  });
});
