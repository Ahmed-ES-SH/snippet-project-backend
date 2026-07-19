# Research: Authenticated Snippet CRUD

**Feature**: 001-snippet-management
**Created**: 2026-07-18

---

## 1. TypeORM Entity Relationships

### Topic
Many-to-many relationship between Snippet and Tag entities.

### Decision
Use TypeORM `@ManyToMany` with `@JoinTable` on the Snippet side.

### Rationale
- TypeORM's `@ManyToMany` creates a junction table automatically
- Snippet owns the relationship (creates/updates tags during snippet operations)
- Tag is a lightweight supporting entity, not independently managed

### Implementation

```typescript
// snippet.entity.ts
@ManyToMany(() => Tag, (tag) => tag.snippets, { cascade: true })
@JoinTable({ name: 'snippet_tags' })
tags: Tag[];

// tag.entity.ts
@ManyToMany(() => Snippet, (snippet) => snippet.tags)
snippets: Snippet[];
```

### Alternatives Considered
- **Separate TagService**: Rejected — tag management is out of scope for this feature
- **JSON array for tags**: Rejected — violates data integrity principles, prevents tag reuse

---

## 2. NestJS Module Structure

### Topic
Feature-first module organization for Snippet module.

### Decision
Create a dedicated `snippet/` module following the project's established pattern from AGENTS.md.

### Rationale
- Constitution Principle III requires feature-oriented modular architecture
- Each feature owns its own module, controller, services, DTOs, entities, tests
- Existing `user/` and `auth/` modules establish this pattern

### Structure

```
src/snippet/
├── snippet.module.ts          # Module definition
├── snippet.controller.ts      # HTTP layer (thin)
├── snippet.service.ts         # Orchestration layer
│
├── dto/                       # Validation only
│   ├── create-snippet.dto.ts
│   ├── update-snippet.dto.ts
│   └── snippet-response.dto.ts
│
├── entities/                  # TypeORM entities
│   ├── snippet.entity.ts
│   └── tag.entity.ts
│
├── services/                  # Business logic
│   ├── create-snippet.service.ts
│   ├── find-snippet.service.ts
│   ├── update-snippet.service.ts
│   └── delete-snippet.service.ts
│
├── guards/                    # Authorization
│   └── snippet-ownership.guard.ts
│
└── interceptors/              # Cross-cutting concerns
    └── snippet-logging.interceptor.ts
```

### Alternatives Considered
- **Single large service**: Rejected — violates "keep services small" principle
- **Shared common services**: Rejected — would create cross-module coupling

---

## 3. Ownership Enforcement Patterns

### Topic
Service-layer ownership verification for snippet operations.

### Decision
Implement ownership check in each service method before executing the operation.

### Rationale
- Constitution Principle IV requires authorization at service layer
- Single responsibility: each service validates its own preconditions
- Clear error messaging: service returns consistent "not found" response

### Implementation Pattern

```typescript
// In each service method:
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

### Alternatives Considered
- **Guard-based check**: Considered — but service layer is more explicit per Constitution
- **Repository-level filtering**: Considered — but ownership logic belongs in business layer

---

## 4. Structured Error Responses

### Topic
Consistent error response format across the snippet API.

### Decision
Use NestJS Exception Filter to standardize error responses.

### Rationale
- Specification Requirement 6 defines structured error format
- Exception Filter provides consistent handling across all endpoints
- Prevents implementation leakage into individual services

### Response Format

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "Title must not be empty"
    }
  ]
}
```

### Implementation
- Create `AllExceptionsFilter` in `common/` (if not exists)
- Register globally in `main.ts`
- Services throw standard NestJS exceptions (NotFoundException, BadRequestException)

### Alternatives Considered
- **Per-controller error handling**: Rejected — repetitive, inconsistent
- **Custom exception classes**: Considered — but standard NestJS exceptions sufficient for MVP

---

## 5. Logging Strategy

### Topic
Structured logging for snippet CRUD operations.

### Decision
Use NestJS Interceptor for operation logging, console for error logging.

### Rationale
- Specification Requirement 7 requires logging for create, update, delete
- Interceptor pattern provides clean separation of concerns
- Console logging is sufficient for MVP (no external logging service)

### Implementation

```typescript
// snippet-logging.interceptor.ts
@Injectable()
export class SnippetLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const method = request.method;
    const path = request.path;

    return next.handle().pipe(
      tap(() => {
        console.log(JSON.stringify({
          event: 'snippet_operation',
          method,
          path,
          userId,
          timestamp: new Date().toISOString(),
        }));
      }),
    );
  }
}
```

### Alternatives Considered
- **Winston/Pino**: Rejected — adds dependency, console sufficient for MVP
- **Database logging**: Rejected — adds complexity, console adequate

---

## Summary

All research topics resolved. No NEEDS CLARIFICATION items remain. Ready to proceed with data model and API contracts.
