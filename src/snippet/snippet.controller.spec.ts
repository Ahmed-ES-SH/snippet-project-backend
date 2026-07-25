import { Test, TestingModule } from '@nestjs/testing';

import { SnippetController } from './snippet.controller';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { FindSnippetsQueryDto } from './dto/find-snippets-query.dto';
import { Snippet } from './entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////////// Snippet Controller Spec //////////////////
//////////////////////////////////////////////////////////

describe('SnippetController', () => {
  let controller: SnippetController;

  const mockCreateSnippetService = { create: jest.fn() };
  const mockFindSnippetService = { findOne: jest.fn(), findAll: jest.fn() };
  const mockUpdateSnippetService = { update: jest.fn() };
  const mockDeleteSnippetService = { remove: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SnippetController],
      providers: [
        { provide: CreateSnippetService, useValue: mockCreateSnippetService },
        { provide: FindSnippetService, useValue: mockFindSnippetService },
        { provide: UpdateSnippetService, useValue: mockUpdateSnippetService },
        { provide: DeleteSnippetService, useValue: mockDeleteSnippetService },
      ],
    })
      .overrideGuard(SnippetOwnershipGuard)
      .useValue({ canActivate: jest.fn().mockResolvedValue(true) })
      .compile();

    controller = module.get<SnippetController>(SnippetController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //////////////////////////////////////////////////////////
  ////////////////////// create /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('create', () => {
    it('should return created snippet with ownerId', async () => {
      const dto: CreateSnippetDto = {
        title: 'Test',
        sourceCode: 'console.log("test")',
      };
      const userId = 'user-1';
      const expected = { id: 'snippet-1', ...dto, ownerId: userId };
      mockCreateSnippetService.create.mockResolvedValue(expected);

      const result = await controller.create(dto, userId);

      expect(result).toEqual(expected);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////////// findAll /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findAll', () => {
    const userId = 'user-1';
    const defaultQuery: FindSnippetsQueryDto = {
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    };

    it('should return paginated snippets for the user', async () => {
      const expected = {
        data: [{ id: 's1', title: 'First' }],
        meta: {
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
      mockFindSnippetService.findAll.mockResolvedValue(expected);

      const result = await controller.findAll(userId, defaultQuery);

      expect(result).toEqual(expected);
    });

    //////////////////////////////////////////////////////////
    ///////////////// Empty & out-of-range ///////////////////
    //////////////////////////////////////////////////////////

    it('should return empty data with total=0 for empty dataset', async () => {
      const expected = {
        data: [],
        meta: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
      mockFindSnippetService.findAll.mockResolvedValue(expected);

      const result = await controller.findAll(userId, defaultQuery);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
      expect(result.meta.totalPages).toBe(0);
    });

    it('should return empty data with accurate meta for out-of-range page', async () => {
      const expected = {
        data: [],
        meta: {
          page: 999,
          limit: 20,
          total: 50,
          totalPages: 3,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      };
      mockFindSnippetService.findAll.mockResolvedValue(expected);

      const result = await controller.findAll(userId, {
        ...defaultQuery,
        page: 999,
      });

      expect(result.data).toEqual([]);
      expect(result.meta.page).toBe(999);
      expect(result.meta.hasNextPage).toBe(false);
      expect(result.meta.hasPreviousPage).toBe(true);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////////// findOne /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('findOne', () => {
    it('should return the snippet entity', () => {
      const snippet = {
        id: 'snippet-1',
        title: 'Test',
        ownerId: 'user-1',
        tags: [],
      } as unknown as Snippet;
      mockFindSnippetService.findOne.mockReturnValue(snippet);

      const result = controller.findOne(snippet);

      expect(result).toEqual(snippet);
    });
  });

  //////////////////////////////////////////////////////////
  ////////////////////// update /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('update', () => {
    it('should return updated snippet', async () => {
      const dto: UpdateSnippetDto = { title: 'Updated Title' };
      const snippet = {
        id: 'snippet-1',
        ownerId: 'user-1',
        tags: [],
      } as unknown as Snippet;
      const expected = { id: 'snippet-1', ...dto, ownerId: 'user-1' };
      mockUpdateSnippetService.update.mockResolvedValue(expected);

      const result = await controller.update(dto, snippet);

      expect(result).toEqual(expected);
    });
  });

  //////////////////////////////////////////////////////////
  ////////////////////// remove /////////////////////////////
  //////////////////////////////////////////////////////////

  describe('remove', () => {
    it('should return success message after deletion', async () => {
      const snippet = {
        id: 'snippet-1',
        ownerId: 'user-1',
      } as unknown as Snippet;
      mockDeleteSnippetService.remove.mockResolvedValue(undefined);

      const result = await controller.remove(snippet);

      expect(result).toEqual({ message: 'Snippet deleted successfully' });
    });
  });
});
