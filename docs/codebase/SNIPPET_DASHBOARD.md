# Snippet & Dashboard Modules

This document contains all code for the Snippet and Dashboard modules which handle code snippet management and user dashboard analytics.

---

## Table of Contents

- [Snippet Module](#snippet-module)
  - [snippet.module.ts](#snippetmodulets)
  - [snippet.controller.ts](#snippetcontrollerts)
  - [snippet.controller.spec.ts](#snippetcontrollerspects)
  - [entities/snippet.entity.ts](#entiitiessnippet-entityts)
  - [entities/tag.entity.ts](#entitiestag-entityts)
  - [dto/create-snippet.dto.ts](#dtocreate-snippetdtots)
  - [dto/update-snippet.dto.ts](#dtoupdate-snippetdtots)
  - [dto/find-snippets-query.dto.ts](#dtofind-snippets-querydtots)
  - [dto/find-snippets-query.dto.spec.ts](#dtofind-snippets-querydtospects)
  - [dto/snippet-response.dto.ts](#dtosnippet-responsedtots)
  - [dto/snippets-response.dto.ts](#dtosnippets-responsedtots)
  - [dto/tag-response.dto.ts](#dtotag-responsedtots)
  - [services/create-snippet.service.ts](#servicescreate-snippet-servicets)
  - [services/find-snippet.service.ts](#servicesfind-snippet-servicets)
  - [services/update-snippet.service.ts](#servicesupdate-snippet-servicets)
  - [services/delete-snippet.service.ts](#servicesdelete-snippet-servicets)
  - [services/resolve-tags.service.ts](#servicesresolve-tags-servicets)
  - [services/tag-cleanup.service.ts](#servicestag-cleanup-servicets)
  - [decorators/snippet.decorator.ts](#decoratorssnippet-decoratorts)
  - [guards/snippet-ownership.guard.ts](#guardssnippet-ownership-guardts)
  - [interceptors/snippet-logging.interceptor.ts](#interceptorssnippet-logging-interceptorts)
  - [interfaces/snippets-response.interface.ts](#interfacessnippets-response-interfacets)
- [Dashboard Module](#dashboard-module)
  - [dashboard.module.ts](#dashboardmodulets)
  - [dashboard.controller.ts](#dashboardcontrollerts)
  - [dashboard.service.ts](#dashboardservicets)
  - [dashboard.controller.spec.ts](#dashboardcontrollerspects)
  - [dashboard.service.spec.ts](#dashboardservicespects)
  - [dto/dashboard-query.dto.ts](#dtodashboard-querydtots)
  - [dto/dashboard-response.dto.ts](#dtodashboard-responsedtots)
  - [dto/dashboard-counts.dto.ts](#dtodashboard-countsdtots)
  - [dto/dashboard-language.dto.ts](#dtodashboard-languagedtots)
  - [dto/dashboard-tag.dto.ts](#dtodashboard-tagdtots)
  - [dto/dashboard-activity.dto.ts](#dtodashboard-activitydtots)

---

# Snippet Module

---

## `snippet.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Snippet } from './entities/snippet.entity';
import { Tag } from './entities/tag.entity';
import { SnippetController } from './snippet.controller';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { ResolveTagsService } from './services/resolve-tags.service';
import { TagCleanupService } from './services/tag-cleanup.service';
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';

@Module({
  imports: [TypeOrmModule.forFeature([Snippet, Tag])],
  controllers: [SnippetController],
  providers: [
    CreateSnippetService,
    FindSnippetService,
    UpdateSnippetService,
    DeleteSnippetService,
    ResolveTagsService,
    TagCleanupService,
    SnippetOwnershipGuard,
    SnippetLoggingInterceptor,
  ],
  exports: [],
})
export class SnippetModule {}
```

---

## `snippet.controller.ts`

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UseGuards,
  ClassSerializerInterceptor,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiCookieAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { FindSnippetsQueryDto } from './dto/find-snippets-query.dto';
import { SnippetResponseDto } from './dto/snippet-response.dto';
import { SnippetsResponseDto } from './dto/snippets-response.dto';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { Snippet } from './decorators/snippet.decorator';
import { Snippet as SnippetEntity } from './entities/snippet.entity';

//////////////////////////////////////////////////////////
///////////////////// Snippet Controller //////////////////////
//////////////////////////////////////////////////////////

@ApiTags('Snippets')
@ApiCookieAuth()
@UseInterceptors(ClassSerializerInterceptor, SnippetLoggingInterceptor)
@Controller('snippets')
export class SnippetController {
  constructor(
    private readonly createSnippetService: CreateSnippetService,
    private readonly findSnippetService: FindSnippetService,
    private readonly updateSnippetService: UpdateSnippetService,
    private readonly deleteSnippetService: DeleteSnippetService,
  ) {}

  //////////////////////////////////////////////////////////
  ///////////////////// POST /snippets /////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Create a new snippet',
    description: 'Creates a new code snippet with optional tags.',
  })
  @ApiBody({ type: CreateSnippetDto })
  @ApiResponse({
    status: 201,
    description: 'Snippet created successfully.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async create(
    @Body() createSnippetDto: CreateSnippetDto,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.createSnippetService.create(createSnippetDto, userId);
  }

  //////////////////////////////////////////////////////////
  ///////////////////// GET /snippets //////////////////////
  //////////////////////////////////////////////////////////

  @Get()
  @ApiOperation({
    summary: 'List user snippets',
    description:
      'Retrieves paginated snippets owned by the authenticated user. ' +
      'The meta block includes hasNextPage and hasPreviousPage for client-side navigation.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (min 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page (1–100, default 20)',
    example: 20,
  })
  @ApiResponse({
    status: 200,
    description:
      'Paginated list of user snippets. ' +
      'meta.hasNextPage / meta.hasPreviousPage enable stable client-side paging.',
    type: SnippetsResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: FindSnippetsQueryDto,
  ): Promise<SnippetsResponseDto> {
    return this.findSnippetService.findAll(userId, query);
  }

  //////////////////////////////////////////////////////////
  //////////////// GET /snippets/:id ///////////////////////
  //////////////////////////////////////////////////////////

  @Get(':id')
  @UseGuards(SnippetOwnershipGuard)
  @ApiOperation({
    summary: 'Get snippet by ID',
    description: 'Retrieves a single snippet by its identifier.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Snippet found.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  findOne(@Snippet() snippet: SnippetEntity): SnippetResponseDto {
    return this.findSnippetService.findOne(snippet);
  }

  //////////////////////////////////////////////////////////
  //////////////// PATCH /snippets/:id /////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Patch(':id')
  @UseGuards(SnippetOwnershipGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Update snippet',
    description:
      'Updates a snippet with the provided fields. Only provided fields are updated.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiBody({ type: UpdateSnippetDto })
  @ApiResponse({
    status: 200,
    description: 'Snippet updated successfully.',
    type: SnippetResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  async update(
    @Body() updateSnippetDto: UpdateSnippetDto,
    @Snippet() snippet: SnippetEntity,
  ): Promise<SnippetResponseDto> {
    return this.updateSnippetService.update(updateSnippetDto, snippet);
  }

  //////////////////////////////////////////////////////////
  //////////////// DELETE /snippets/:id ////////////////////
  //////////////////////////////////////////////////////////

  @UseGuards(CsrfGuard)
  @Delete(':id')
  @UseGuards(SnippetOwnershipGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Delete snippet',
    description: 'Permanently deletes a snippet.',
  })
  @ApiParam({
    name: 'id',
    description: 'Snippet UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Snippet deleted successfully.',
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 404,
    description: 'Snippet not found.',
  })
  async remove(
    @Snippet() snippet: SnippetEntity,
  ): Promise<{ message: string }> {
    await this.deleteSnippetService.remove(snippet);
    return { message: 'Snippet deleted successfully' };
  }
}
```

---

## `snippet.controller.spec.ts`

```typescript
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
```

---

## `entities/snippet.entity.ts`

```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity';
import { Tag } from './tag.entity';

//////////////////////////////////////////////////////////
/////////////////// Snippet Entity ///////////////////////
//////////////////////////////////////////////////////////

@Entity('snippets')
export class Snippet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'varchar',
    length: 255,
  })
  title: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  description: string | null;

  @Column({
    type: 'text',
  })
  sourceCode: string;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  language: string | null;

  @Column({
    type: 'boolean',
    default: false,
  })
  favorite: boolean;

  @Index('IDX_snippet_owner')
  @Column({
    type: 'uuid',
  })
  ownerId: string;

  @ManyToOne(() => User)
  owner: User;

  @ManyToMany(() => Tag, (tag) => tag.snippets)
  @JoinTable({
    name: 'snippet_tags',
    joinColumn: { name: 'snippetId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' },
  })
  tags: Tag[];

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamptz',
  })
  updatedAt: Date;
}
```

---

## `entities/tag.entity.ts`

```typescript
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Snippet } from './snippet.entity';

//////////////////////////////////////////////////////////
//////////////////// Tag Entity //////////////////////////
//////////////////////////////////////////////////////////

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({
    type: 'varchar',
    length: 100,
  })
  name: string;

  @CreateDateColumn({
    type: 'timestamptz',
  })
  createdAt: Date;

  @ManyToMany(() => Snippet, (snippet) => snippet.tags)
  snippets: Snippet[];
}
```

---

## `dto/create-snippet.dto.ts`

```typescript
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
////////////////// Create Snippet DTO ////////////////////
//////////////////////////////////////////////////////////

export class CreateSnippetDto {
  @ApiProperty({
    description: 'Snippet title',
    example: 'Hello World',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    description: 'Snippet description',
    example: 'A simple hello world program',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
    maxLength: 50000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50_000)
  sourceCode: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  language?: string;

  @ApiPropertyOptional({
    description: 'Whether the snippet is a favorite',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  favorite?: boolean;

  @ApiPropertyOptional({
    description: 'Array of tag names',
    example: ['javascript', 'utility'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
```

---

## `dto/update-snippet.dto.ts`

```typescript
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
////////////////// Update Snippet DTO ////////////////////
//////////////////////////////////////////////////////////

export class UpdateSnippetDto {
  @ApiPropertyOptional({
    description: 'Snippet title',
    example: 'Hello World',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    description: 'Snippet description',
    example: 'A simple hello world program',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
    maxLength: 50000,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50_000)
  sourceCode?: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  language?: string;

  @ApiPropertyOptional({
    description: 'Whether the snippet is a favorite',
  })
  @IsOptional()
  @IsBoolean()
  favorite?: boolean;

  @ApiPropertyOptional({
    description: 'Array of tag names',
    example: ['javascript', 'utility'],
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
```

---

## `dto/find-snippets-query.dto.ts`

```typescript
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Find Snippets Query DTO //////////////////
//////////////////////////////////////////////////////////

export class FindSnippetsQueryDto {
  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 20,
    default: 20,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    enum: ['createdAt', 'updatedAt', 'title'],
    example: 'createdAt',
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'title'])
  sortBy = 'createdAt';

  @ApiPropertyOptional({
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    example: 'DESC',
    default: 'DESC',
  })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC';
}
```

---

## `dto/find-snippets-query.dto.spec.ts`

```typescript
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { FindSnippetsQueryDto } from './find-snippets-query.dto';

//////////////////////////////////////////////////////////
////////////////// FindSnippetsQueryDto Spec //////////////
//////////////////////////////////////////////////////////

describe('FindSnippetsQueryDto', () => {
  const validQuery = {
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  };

  //////////////////////////////////////////////////////////
  ///////////////// page validation ////////////////////////
  //////////////////////////////////////////////////////////

  describe('page validation', () => {
    it.each([
      { label: 'page=0', input: { ...validQuery, page: 0 } },
      { label: 'page=abc', input: { ...validQuery, page: 'abc' } },
      { label: 'page=1.5', input: { ...validQuery, page: 1.5 } },
      { label: 'page=-1', input: { ...validQuery, page: -1 } },
    ])('$label should fail validation', async ({ input }) => {
      const dto = plainToInstance(FindSnippetsQueryDto, input);
      const errors = await validate(dto);

      const pageErrors = errors.filter((e) => e.property === 'page');
      expect(pageErrors.length).toBeGreaterThan(0);
    });

    it('should accept valid page=1', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {
        ...validQuery,
        page: 1,
      });
      const errors = await validate(dto);

      const pageErrors = errors.filter((e) => e.property === 'page');
      expect(pageErrors).toHaveLength(0);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////// limit validation ///////////////////////
  //////////////////////////////////////////////////////////

  describe('limit validation', () => {
    it.each([
      { label: 'limit=0', input: { ...validQuery, limit: 0 } },
      { label: 'limit=101', input: { ...validQuery, limit: 101 } },
      { label: 'limit=20.5', input: { ...validQuery, limit: 20.5 } },
      { label: 'limit=-5', input: { ...validQuery, limit: -5 } },
    ])('$label should fail validation', async ({ input }) => {
      const dto = plainToInstance(FindSnippetsQueryDto, input);
      const errors = await validate(dto);

      const limitErrors = errors.filter((e) => e.property === 'limit');
      expect(limitErrors.length).toBeGreaterThan(0);
    });

    it('should accept valid limit=100', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {
        ...validQuery,
        limit: 100,
      });
      const errors = await validate(dto);

      const limitErrors = errors.filter((e) => e.property === 'limit');
      expect(limitErrors).toHaveLength(0);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////// defaults ///////////////////////////////
  //////////////////////////////////////////////////////////

  describe('defaults', () => {
    it('should apply default page=1 and limit=20 when omitted', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
    });
  });
});
```

---

## `dto/snippet-response.dto.ts`

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TagResponseDto } from './tag-response.dto';

//////////////////////////////////////////////////////////
//////////////// Snippet Response DTO ////////////////////
//////////////////////////////////////////////////////////

export class SnippetResponseDto {
  @ApiProperty({
    description: 'Snippet identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Snippet title',
    example: 'Hello World',
  })
  title: string;

  @ApiPropertyOptional({
    description: 'Snippet description',
    example: 'A simple hello world program',
  })
  description: string | null;

  @ApiProperty({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
  })
  sourceCode: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
  })
  language: string | null;

  @ApiProperty({
    description: 'Whether the snippet is a favorite',
    example: false,
  })
  favorite: boolean;

  @ApiProperty({
    description: 'Owner identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  ownerId: string;

  @ApiProperty({
    description: 'Associated tags',
    type: [TagResponseDto],
  })
  tags: TagResponseDto[];

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  updatedAt: Date;
}
```

---

## `dto/snippets-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { SnippetResponseDto } from './snippet-response.dto';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';

//////////////////////////////////////////////////////////
///////////////// Snippets Response DTO ////////////////////
//////////////////////////////////////////////////////////

export class SnippetsResponseDto {
  @ApiProperty({
    description: 'Array of snippet objects',
    type: [SnippetResponseDto],
  })
  data: SnippetResponseDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;
}
```

---

## `dto/tag-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
////////////////// Tag Response DTO //////////////////////
//////////////////////////////////////////////////////////

export class TagResponseDto {
  @ApiProperty({
    description: 'Tag identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Tag name',
    example: 'javascript',
  })
  name: string;
}
```

---

## `services/create-snippet.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { CreateSnippetDto } from '../dto/create-snippet.dto';
import { ResolveTagsService } from './resolve-tags.service';

//////////////////////////////////////////////////////////
////////////////// Create Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class CreateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    private readonly resolveTagsService: ResolveTagsService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    createSnippetDto: CreateSnippetDto,
    ownerId: string,
  ): Promise<Snippet> {
    return this.dataSource.transaction(async (manager) => {
      const { tags: tagNames, ...snippetData } = createSnippetDto;

      const snippet = manager.create(Snippet, {
        ...snippetData,
        ownerId,
      });

      if (tagNames && tagNames.length > 0) {
        snippet.tags = await this.resolveTagsService.resolve(tagNames, manager);
      }

      return manager.save(snippet);
    });
  }
}
```

---

## `services/find-snippet.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { FindSnippetsQueryDto } from '../dto/find-snippets-query.dto';
import { SnippetsResponse } from '../interfaces/snippets-response.interface';

//////////////////////////////////////////////////////////
/////////////////// Find Snippet Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class FindSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  findOne(snippet: Snippet): Snippet {
    return snippet;
  }

  //////////////////////////////////////////////////////////
  // NOTE: When spec 002's QueryBuilder path is active with
  // leftJoin('snippet.tags'), total MUST be computed as a
  // DISTINCT snippet-id count to avoid tag-join inflation.
  // skip/take must be the final step after all andWhere/sort.
  //////////////////////////////////////////////////////////

  async findAll(
    ownerId: string,
    query: FindSnippetsQueryDto,
  ): Promise<SnippetsResponse> {
    const { page, limit, sortBy, sortOrder } = query;

    const order: FindOptionsOrder<Snippet> = {
      [sortBy]: sortOrder,
    };

    const [data, total] = await this.snippetRepository.findAndCount({
      where: { ownerId },
      relations: { tags: true },
      order,
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
```

---

## `services/update-snippet.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';
import { ResolveTagsService } from './resolve-tags.service';

//////////////////////////////////////////////////////////
////////////////// Update Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class UpdateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    private readonly resolveTagsService: ResolveTagsService,
    private readonly dataSource: DataSource,
  ) {}

  async update(
    updateSnippetDto: UpdateSnippetDto,
    snippet: Snippet,
  ): Promise<Snippet> {
    return this.dataSource.transaction(async (manager) => {
      const { tags: tagNames, ...updateData } = updateSnippetDto;

      Object.assign(snippet, updateData);

      if (tagNames !== undefined) {
        snippet.tags = await this.resolveTagsService.resolve(tagNames, manager);
      }

      return manager.save(snippet);
    });
  }
}
```

---

## `services/delete-snippet.service.ts`

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
////////////////// Delete Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class DeleteSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async remove(snippet: Snippet): Promise<void> {
    const result = await this.snippetRepository.delete({
      id: snippet.id,
      ownerId: snippet.ownerId,
    });

    if (result.affected === 0) {
      throw new NotFoundException('Snippet not found');
    }
  }
}
```

---

## `services/resolve-tags.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, EntityManager } from 'typeorm';

import { Tag } from '../entities/tag.entity';

//////////////////////////////////////////////////////////
/////////////////// Resolve Tags Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class ResolveTagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async resolve(tagNames: string[], manager?: EntityManager): Promise<Tag[]> {
    const uniqueNames = [
      ...new Set(tagNames.map((n) => n.trim().toLowerCase())),
    ].filter(Boolean);

    if (uniqueNames.length === 0) return [];

    const repo = manager ? manager.getRepository(Tag) : this.tagRepository;

    await repo
      .createQueryBuilder()
      .insert()
      .into(Tag)
      .values(uniqueNames.map((name) => ({ name })))
      .orIgnore()
      .execute();

    return repo.find({ where: { name: In(uniqueNames) } });
  }
}
```

---

## `services/tag-cleanup.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';

import { Tag } from '../entities/tag.entity';

//////////////////////////////////////////////////////////
////////////////// Tag Cleanup Service /////////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class TagCleanupService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  @Cron('0 3 * * *')
  async pruneOrphanedTags(): Promise<void> {
    await this.tagRepository
      .createQueryBuilder('tag')
      .leftJoin('tag.snippets', 'snippet')
      .where('snippet.id IS NULL')
      .delete()
      .execute();
  }
}
```

---

## `decorators/snippet.decorator.ts`

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

//////////////////////////////////////////////////////////
/////////////////// Snippet Decorator ////////////////////
//////////////////////////////////////////////////////////

interface SnippetRequest extends Request {
  snippet?: Record<string, unknown>;
}

export const Snippet = createParamDecorator(
  (data: string, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<SnippetRequest>();
    const { snippet } = request;

    return data ? snippet?.[data] : snippet;
  },
);
```

---

## `guards/snippet-ownership.guard.ts`

```typescript
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

@Injectable()
export class SnippetOwnershipGuard implements CanActivate {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const snippetId = request.params.id;

    if (!user || !snippetId) {
      throw new NotFoundException('Snippet not found');
    }

    const snippet = await this.snippetRepository.findOne({
      where: { id: snippetId, ownerId: user.id },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    request.snippet = snippet;

    return true;
  }
}
```

---

## `interceptors/snippet-logging.interceptor.ts`

```typescript
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';

//////////////////////////////////////////////////////////
////////////// Snippet Logging Interceptor ///////////////
//////////////////////////////////////////////////////////

@Injectable()
export class SnippetLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(SnippetLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url } = request;
    const userId = (request.user as { id?: string })?.id;
    const now = Date.now();

    return next.handle().pipe(
      tap(() => {
        const elapsed = Date.now() - now;
        this.logger.log(
          `${method} ${url} ${elapsed}ms user=${userId ?? 'anonymous'}`,
        );
      }),
      catchError((error) => {
        const elapsed = Date.now() - now;
        this.logger.error(
          `${method} ${url} ${elapsed}ms user=${userId ?? 'anonymous'} error=${error.message}`,
        );
        return throwError(() => error);
      }),
    );
  }
}
```

---

## `interfaces/snippets-response.interface.ts`

```typescript
import { Snippet } from '../entities/snippet.entity';

export interface SnippetsResponse {
  data: Snippet[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
```

---

# Dashboard Module

---

## `dashboard.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Snippet } from '../snippet/entities/snippet.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

//////////////////////////////////////////////////////////
/////////////////// Dashboard Module //////////////////////
//////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Snippet])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
```

---

## `dashboard.controller.ts`

```typescript
import {
  Controller,
  Get,
  Query,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
} from '@nestjs/swagger';

import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

//////////////////////////////////////////////////////////
/////////////////// Dashboard Controller //////////////////
//////////////////////////////////////////////////////////

@ApiTags('Dashboard')
@ApiCookieAuth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  //////////////////////////////////////////////////////////
  ///////////////////// GET /dashboard /////////////////////
  //////////////////////////////////////////////////////////

  @Get()
  @ApiOperation({
    summary: 'Get dashboard summary',
    description:
      "Returns aggregated summary data for the authenticated user's snippets including counts, languages, tags, and recent activity.",
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard summary data.',
    type: DashboardResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error.',
  })
  async getDashboard(
    @CurrentUser('id') userId: string,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    return this.dashboardService.getDashboard(userId, query);
  }
}
```

---

## `dashboard.service.ts`

```typescript
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../snippet/entities/snippet.entity';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';
import { DashboardCountsDto } from './dto/dashboard-counts.dto';
import { DashboardLanguageDto } from './dto/dashboard-language.dto';
import { DashboardTagDto } from './dto/dashboard-tag.dto';
import { DashboardActivityDto } from './dto/dashboard-activity.dto';

//////////////////////////////////////////////////////////
////////////////// Dashboard Service /////////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async getDashboard(
    userId: string,
    query: DashboardQueryDto,
  ): Promise<DashboardResponseDto> {
    this.logger.log(
      `Dashboard accessed by user: ${userId} at ${new Date().toISOString()}`,
    );

    try {
      const { languagesLimit, tagsLimit, activityLimit } = query;

      const [counts, languages, tags, recentActivity] = await Promise.all([
        this.getCounts(userId),
        this.getLanguages(userId, languagesLimit),
        this.getTags(userId, tagsLimit),
        this.getRecentActivity(userId, activityLimit),
      ]);

      return { counts, languages, tags, recentActivity };
    } catch (error) {
      this.logger.error(
        `Dashboard query failed for user: ${userId}`,
        error instanceof Error ? error.stack : error,
      );
      throw error;
    }
  }

  private async getCounts(userId: string): Promise<DashboardCountsDto> {
    const [total, favorite] = await Promise.all([
      this.snippetRepository.count({ where: { ownerId: userId } }),
      this.snippetRepository.count({
        where: { ownerId: userId, favorite: true },
      }),
    ]);

    return { total, favorite };
  }

  private async getLanguages(
    userId: string,
    limit: number,
  ): Promise<DashboardLanguageDto[]> {
    const result = await this.snippetRepository
      .createQueryBuilder('snippet')
      .select('snippet.language', 'name')
      .addSelect('COUNT(*)', 'count')
      .where('snippet.ownerId = :userId', { userId })
      .andWhere('snippet.language IS NOT NULL')
      .groupBy('snippet.language')
      .orderBy('count', 'DESC')
      .addOrderBy('name', 'ASC')
      .limit(limit)
      .getRawMany<{ name: string; count: string }>();

    return result.map((item) => ({
      name: item.name,
      count: parseInt(item.count, 10),
    }));
  }

  private async getTags(
    userId: string,
    limit: number,
  ): Promise<DashboardTagDto[]> {
    const result = await this.snippetRepository
      .createQueryBuilder('snippet')
      .innerJoin('snippet.tags', 'tag')
      .select('tag.name', 'name')
      .addSelect('COUNT(*)', 'count')
      .where('snippet.ownerId = :userId', { userId })
      .groupBy('tag.name')
      .orderBy('count', 'DESC')
      .addOrderBy('name', 'ASC')
      .limit(limit)
      .getRawMany<{ name: string; count: string }>();

    return result.map((item) => ({
      name: item.name,
      count: parseInt(item.count, 10),
    }));
  }

  private async getRecentActivity(
    userId: string,
    limit: number,
  ): Promise<DashboardActivityDto[]> {
    const snippets = await this.snippetRepository.find({
      where: { ownerId: userId },
      order: { updatedAt: 'DESC', createdAt: 'DESC' },
      take: limit,
      select: {
        id: true,
        title: true,
        language: true,
        favorite: true,
        updatedAt: true,
        createdAt: true,
      },
    });

    return snippets.map((snippet) => ({
      id: snippet.id,
      title: snippet.title,
      language: snippet.language,
      favorite: snippet.favorite,
      updatedAt: snippet.updatedAt,
      createdAt: snippet.createdAt,
    }));
  }
}
```

---

## `dashboard.controller.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';
import { DashboardResponseDto } from './dto/dashboard-response.dto';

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
      expect(result.counts).toHaveProperty('favorite');
    });

    it('should return 200 with zero counts and empty arrays for user with no snippets', async () => {
      const emptyResponse: DashboardResponseDto = {
        counts: { total: 0, favorite: 0 },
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
```

---

## `dashboard.service.spec.ts`

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { DashboardService } from './dashboard.service';
import { Snippet } from '../snippet/entities/snippet.entity';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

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
          favorite: false,
          updatedAt: new Date('2026-07-18T10:00:00Z'),
          createdAt: new Date('2026-07-18T09:00:00Z'),
        },
      ]);

      const result = await service.getDashboard(userId, defaultQuery);

      expect(result).toEqual({
        counts: {
          total: 10,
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
        .mockResolvedValueOnce(0);

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      mockSnippetRepository.find.mockResolvedValue([]);

      const result = await service.getDashboard(userId, defaultQuery);

      expect(result).toEqual({
        counts: { total: 0, favorite: 0 },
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
        .mockResolvedValueOnce(0);

      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([{ name: 'TypeScript', count: '2' }])
        .mockResolvedValueOnce([{ name: 'backend', count: '1' }]);

      mockSnippetRepository.find.mockResolvedValue([
        {
          id: 's1',
          title: 'Snippet 1',
          language: 'TypeScript',
          favorite: false,
          updatedAt: new Date('2026-07-18T10:00:00Z'),
          createdAt: new Date('2026-07-18T09:00:00Z'),
        },
      ]);

      const result = await service.getDashboard(userId, query);

      expect(result.counts).toEqual({
        total: 2,
        favorite: 0,
      });
      expect(result.languages).toHaveLength(1);
      expect(result.tags).toHaveLength(1);
      expect(result.recentActivity).toHaveLength(1);
    });
  });
});
```

---

## `dto/dashboard-query.dto.ts`

```typescript
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Query DTO /////////////////////
//////////////////////////////////////////////////////////

export class DashboardQueryDto {
  @ApiPropertyOptional({
    description: 'Maximum number of languages to return',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  languagesLimit = 10;

  @ApiPropertyOptional({
    description: 'Maximum number of tags to return',
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  tagsLimit = 10;

  @ApiPropertyOptional({
    description: 'Maximum number of recent activity items to return',
    example: 5,
    default: 5,
    minimum: 1,
    maximum: 25,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(25)
  activityLimit = 5;
}
```

---

## `dto/dashboard-response.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

import { DashboardActivityDto } from './dashboard-activity.dto';
import { DashboardCountsDto } from './dashboard-counts.dto';
import { DashboardLanguageDto } from './dashboard-language.dto';
import { DashboardTagDto } from './dashboard-tag.dto';

//////////////////////////////////////////////////////////
///////////////// Dashboard Response DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardResponseDto {
  @ApiProperty({
    description: 'Snippet counts by category',
    type: DashboardCountsDto,
  })
  counts: DashboardCountsDto;

  @ApiProperty({
    description: 'Most used programming languages',
    type: [DashboardLanguageDto],
  })
  languages: DashboardLanguageDto[];

  @ApiProperty({
    description: 'Most used tags',
    type: [DashboardTagDto],
  })
  tags: DashboardTagDto[];

  @ApiProperty({
    description: 'Recently updated snippets',
    type: [DashboardActivityDto],
  })
  recentActivity: DashboardActivityDto[];
}
```

---

## `dto/dashboard-counts.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Counts DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardCountsDto {
  @ApiProperty({
    description: 'Total number of snippets',
    example: 10,
  })
  total: number;

  @ApiProperty({
    description: 'Number of favorite snippets',
    example: 2,
  })
  favorite: number;
}
```

---

## `dto/dashboard-language.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Language DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardLanguageDto {
  @ApiProperty({
    description: 'Programming language name',
    example: 'TypeScript',
  })
  name: string;

  @ApiProperty({
    description: 'Number of snippets using this language',
    example: 15,
  })
  count: number;
}
```

---

## `dto/dashboard-tag.dto.ts`

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Tag DTO //////////////////////
//////////////////////////////////////////////////////////

export class DashboardTagDto {
  @ApiProperty({
    description: 'Tag name',
    example: 'javascript',
  })
  name: string;

  @ApiProperty({
    description: 'Number of snippets with this tag',
    example: 8,
  })
  count: number;
}
```

---

## `dto/dashboard-activity.dto.ts`

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
///////////////// Dashboard Activity DTO //////////////////
//////////////////////////////////////////////////////////

export class DashboardActivityDto {
  @ApiProperty({
    description: 'Snippet identifier',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  id: string;

  @ApiProperty({
    description: 'Snippet title',
    example: 'Hello World',
  })
  title: string;

  @ApiPropertyOptional({
    description: 'Programming language',
    example: 'TypeScript',
  })
  language: string | null;

  @ApiProperty({
    description: 'Whether the snippet is a favorite',
    example: false,
  })
  favorite: boolean;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2026-07-18T10:30:00.000Z',
  })
  createdAt: Date;
}
```
