# Quickstart: Authenticated Snippet CRUD

**Feature**: 001-snippet-management
**Created**: 2026-07-18

---

## Overview

This guide provides the essential information to begin implementing the Authenticated Snippet CRUD feature.

---

## Prerequisites

- Node.js 18+
- PostgreSQL database
- Authenticated user (existing auth system)

---

## Key Files to Create

| File | Purpose |
|------|---------|
| `src/snippet/snippet.module.ts` | Module definition |
| `src/snippet/snippet.controller.ts` | HTTP endpoints |
| `src/snippet/snippet.service.ts` | Orchestration logic |
| `src/snippet/dto/create-snippet.dto.ts` | Create validation |
| `src/snippet/dto/update-snippet.dto.ts` | Update validation |
| `src/snippet/entities/snippet.entity.ts` | Snippet entity |
| `src/snippet/entities/tag.entity.ts` | Tag entity |
| `src/snippet/services/create-snippet.service.ts` | Create business logic |
| `src/snippet/services/find-snippet.service.ts` | Read business logic |
| `src/snippet/services/update-snippet.service.ts` | Update business logic |
| `src/snippet/services/delete-snippet.service.ts` | Delete business logic |
| `src/snippet/guards/snippet-ownership.guard.ts` | Ownership verification |

---

## Entity Skeleton

```typescript
// snippet.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Tag } from './tag.entity';

@Entity('snippets')
export class Snippet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text' })
  sourceCode: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  language: string;

  @Column({ type: 'enum', enum: ['public', 'private'], default: 'private' })
  visibility: 'public' | 'private';

  @Column({ type: 'boolean', default: false })
  favorite: boolean;

  @Column({ type: 'uuid' })
  ownerId: string;

  @ManyToMany(() => Tag, (tag) => tag.snippets, { cascade: true })
  @JoinTable({ name: 'snippet_tags' })
  tags: Tag[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

```typescript
// tag.entity.ts
import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, CreateDateColumn } from 'typeorm';
import { Snippet } from './snippet.entity';

@Entity('tags')
export class Tag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @ManyToMany(() => Snippet, (snippet) => snippet.tags)
  snippets: Snippet[];

  @CreateDateColumn()
  createdAt: Date;
}
```

---

## Service Pattern

```typescript
// create-snippet.service.ts
@Injectable()
export class CreateSnippetService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepository: Repository<Snippet>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async create(dto: CreateSnippetDto, userId: string): Promise<Snippet> {
    // 1. Handle tags (create if not exist)
    const tags = await this.resolveTags(dto.tags);

    // 2. Create snippet
    const snippet = this.snippetRepository.create({
      ...dto,
      ownerId: userId,
      tags,
    });

    // 3. Save and return
    return this.snippetRepository.save(snippet);
  }

  private async resolveTags(tagNames?: string[]): Promise<Tag[]> {
    if (!tagNames || tagNames.length === 0) return [];

    const tags: Tag[] = [];
    for (const name of tagNames) {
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

## Ownership Check Pattern

```typescript
async findOne(id: string, userId: string): Promise<Snippet> {
  const snippet = await this.snippetRepository.findOne({
    where: { id },
    relations: ['tags'],
  });

  if (!snippet || snippet.ownerId !== userId) {
    throw new NotFoundException('Snippet not found');
  }

  return snippet;
}
```

**Key**: Return 404 for both "not found" and "not owned" to prevent resource enumeration.

---

## Error Response Pattern

```typescript
// Use standard NestJS exceptions
throw new BadRequestException({
  message: 'Validation failed',
  errors: [
    { field: 'title', message: 'Title must not be empty' },
  ],
});

throw new NotFoundException('Snippet not found');
```

---

## Testing Checklist

- [ ] Unit test for CreateSnippetService
- [ ] Unit test for FindSnippetService
- [ ] Unit test for UpdateSnippetService
- [ ] Unit test for DeleteSnippetService
- [ ] Integration test for POST /snippets
- [ ] Integration test for GET /snippets
- [ ] Integration test for GET /snippets/:id
- [ ] Integration test for PATCH /snippets/:id
- [ ] Integration test for DELETE /snippets/:id
- [ ] Test ownership enforcement
- [ ] Test tag creation during snippet create/update
- [ ] Test validation errors

---

## Next Steps

1. Create entities (Tag, Snippet)
2. Create DTOs with validation
3. Create services with business logic
4. Create controller with endpoints
5. Register module in AppModule
6. Write unit tests
7. Write integration tests
8. Update Swagger documentation
