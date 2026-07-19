# Snippet Module - All Source Files

---

## src/snippet/snippet.module.ts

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
import { SnippetOwnershipGuard } from './guards/snippet-ownership.guard';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';

//////////////////////////////////////////////////////////
/////////////////// Snippet Module ///////////////////////
//////////////////////////////////////////////////////////

@Module({
  imports: [TypeOrmModule.forFeature([Snippet, Tag])],
  controllers: [SnippetController],
  providers: [
    CreateSnippetService,
    FindSnippetService,
    UpdateSnippetService,
    DeleteSnippetService,
    SnippetOwnershipGuard,
    SnippetLoggingInterceptor,
  ],
  exports: [
    CreateSnippetService,
    FindSnippetService,
    UpdateSnippetService,
    DeleteSnippetService,
    SnippetOwnershipGuard,
    SnippetLoggingInterceptor,
  ],
})
export class SnippetModule {}
```

---

## src/snippet/snippet.controller.ts

```typescript
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiCookieAuth,
} from '@nestjs/swagger';

import { CreateSnippetDto } from './dto/create-snippet.dto';
import { UpdateSnippetDto } from './dto/update-snippet.dto';
import { SnippetResponseDto } from './dto/snippet-response.dto';
import { CreateSnippetService } from './services/create-snippet.service';
import { FindSnippetService } from './services/find-snippet.service';
import { UpdateSnippetService } from './services/update-snippet.service';
import { DeleteSnippetService } from './services/delete-snippet.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { SnippetLoggingInterceptor } from './interceptors/snippet-logging.interceptor';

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

  @Post()
  @HttpCode(HttpStatus.CREATED)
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
    description: 'Retrieves all snippets owned by the authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of user snippets.',
    type: [SnippetResponseDto],
  })
  @ApiResponse({
    status: 401,
    description: 'Not authenticated.',
  })
  async findAll(
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto[]> {
    return this.findSnippetService.findAll(userId);
  }

  //////////////////////////////////////////////////////////
  //////////////// GET /snippets/:id ///////////////////////
  //////////////////////////////////////////////////////////

  @Get(':id')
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
  async findOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.findSnippetService.findOne(id, userId);
  }

  //////////////////////////////////////////////////////////
  //////////////// PATCH /snippets/:id /////////////////////
  //////////////////////////////////////////////////////////

  @Patch(':id')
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
    @Param('id') id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
    @CurrentUser('id') userId: string,
  ): Promise<SnippetResponseDto> {
    return this.updateSnippetService.update(id, userId, updateSnippetDto);
  }

  //////////////////////////////////////////////////////////
  //////////////// DELETE /snippets/:id ////////////////////
  //////////////////////////////////////////////////////////

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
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
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ): Promise<{ message: string }> {
    await this.deleteSnippetService.remove(id, userId);
    return { message: 'Snippet deleted successfully' };
  }
}
```

---

## src/snippet/services/create-snippet.service.ts

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { CreateSnippetDto } from '../dto/create-snippet.dto';

//////////////////////////////////////////////////////////
////////////////// Create Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class CreateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async create(
    createSnippetDto: CreateSnippetDto,
    ownerId: string,
  ): Promise<Snippet> {
    const { tags: tagNames, ...snippetData } = createSnippetDto;

    const snippet = this.snippetRepository.create({
      ...snippetData,
      ownerId,
    });

    if (tagNames && tagNames.length > 0) {
      snippet.tags = await this.resolveTags(tagNames);
    }

    return this.snippetRepository.save(snippet);
  }

  private async resolveTags(tagNames: string[]): Promise<Tag[]> {
    const uniqueNames = [...new Set(tagNames.map((name) => name.trim()))];

    const tags: Tag[] = [];

    for (const name of uniqueNames) {
      let tag = await this.tagRepository.findOne({ where: { name } });

      if (!tag) {
        tag = this.tagRepository.create({ name });
        tag = await this.tagRepository.save(tag);
      }

      tags.push(tag);
    }

    return tags;
  }
}
```

---

## src/snippet/services/find-snippet.service.ts

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';

//////////////////////////////////////////////////////////
/////////////////// Find Snippet Service ///////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class FindSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
  ) {}

  async findOne(id: string, ownerId: string): Promise<Snippet> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
      relations: ['tags'],
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    return snippet;
  }

  async findAll(ownerId: string): Promise<Snippet[]> {
    return this.snippetRepository.find({
      where: { ownerId },
      relations: ['tags'],
      order: { createdAt: 'DESC' },
    });
  }
}
```

---

## src/snippet/services/update-snippet.service.ts

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Snippet } from '../entities/snippet.entity';
import { Tag } from '../entities/tag.entity';
import { UpdateSnippetDto } from '../dto/update-snippet.dto';

//////////////////////////////////////////////////////////
////////////////// Update Snippet Service //////////////////
//////////////////////////////////////////////////////////

@Injectable()
export class UpdateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async update(
    id: string,
    ownerId: string,
    updateSnippetDto: UpdateSnippetDto,
  ): Promise<Snippet> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
      relations: ['tags'],
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    const { tags: tagNames, ...updateData } = updateSnippetDto;

    Object.assign(snippet, updateData);

    if (tagNames !== undefined) {
      snippet.tags = await this.resolveTags(tagNames);
    }

    return this.snippetRepository.save(snippet);
  }

  private async resolveTags(tagNames: string[]): Promise<Tag[]> {
    const uniqueNames = [...new Set(tagNames.map((name) => name.trim()))];

    const tags: Tag[] = [];

    for (const name of uniqueNames) {
      let tag = await this.tagRepository.findOne({ where: { name } });

      if (!tag) {
        tag = this.tagRepository.create({ name });
        tag = await this.tagRepository.save(tag);
      }

      tags.push(tag);
    }

    return tags;
  }
}
```

---

## src/snippet/services/delete-snippet.service.ts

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

  async remove(id: string, ownerId: string): Promise<void> {
    const snippet = await this.snippetRepository.findOne({
      where: { id, ownerId },
    });

    if (!snippet) {
      throw new NotFoundException('Snippet not found');
    }

    await this.snippetRepository.remove(snippet);
  }
}
```

---

## src/snippet/guards/snippet-ownership.guard.ts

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

//////////////////////////////////////////////////////////
//////////////// Snippet Ownership Guard ///////////////////
//////////////////////////////////////////////////////////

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

## src/snippet/interceptors/snippet-logging.interceptor.ts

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
//////////////// Snippet Logging Interceptor ///////////////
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

## src/snippet/entities/snippet.entity.ts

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
import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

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
    type: 'enum',
    enum: SnippetVisibilityEnum,
    default: SnippetVisibilityEnum.PRIVATE,
  })
  visibility: SnippetVisibilityEnum;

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

## src/snippet/entities/tag.entity.ts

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

## src/snippet/enums/snippet-visibility.enum.ts

```typescript
export enum SnippetVisibilityEnum {
  PUBLIC = 'public',
  PRIVATE = 'private',
}
```

---

## src/snippet/dto/create-snippet.dto.ts

```typescript
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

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
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
  })
  @IsString()
  @IsNotEmpty()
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
    description: 'Snippet visibility',
    enum: SnippetVisibilityEnum,
    default: SnippetVisibilityEnum.PRIVATE,
  })
  @IsOptional()
  @IsEnum(SnippetVisibilityEnum)
  visibility?: SnippetVisibilityEnum;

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

## src/snippet/dto/update-snippet.dto.ts

```typescript
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';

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
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Snippet source code',
    example: 'console.log("Hello, World!");',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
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
    description: 'Snippet visibility',
    enum: SnippetVisibilityEnum,
  })
  @IsOptional()
  @IsEnum(SnippetVisibilityEnum)
  visibility?: SnippetVisibilityEnum;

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

## src/snippet/dto/snippet-response.dto.ts

```typescript
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SnippetVisibilityEnum } from '../enums/snippet-visibility.enum';
import { TagResponseDto } from './tag-response.dto';

//////////////////////////////////////////////////////////
////////////////// Snippet Response DTO ////////////////////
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
    description: 'Snippet visibility',
    enum: SnippetVisibilityEnum,
    example: SnippetVisibilityEnum.PRIVATE,
  })
  visibility: SnippetVisibilityEnum;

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

## src/snippet/dto/tag-response.dto.ts

```typescript
import { ApiProperty } from '@nestjs/swagger';

//////////////////////////////////////////////////////////
//////////////////// Tag Response DTO //////////////////////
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
