# Implementation Plan: Authenticated Snippet CRUD

**Feature**: 001-snippet-management
**Status**: Draft
**Created**: 2026-07-18
**Last Updated**: 2026-07-18

---

## Technical Context

### Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Framework | NestJS 11 | Project standard (Constitution) |
| Language | TypeScript | Project standard (Constitution) |
| Database | PostgreSQL | Project standard (Constitution) |
| ORM | TypeORM | Project standard (Constitution) |
| Validation | class-validator, class-transformer | Project standard (Constitution) |
| API Style | REST | Project standard (Constitution) |
| Testing | Jest | Project standard (Constitution) |

### Architecture Pattern

Feature-first modular architecture with:

- Thin controllers (request coordination only)
- Services for business logic
- DTOs for validation
- TypeORM entities for data modeling
- Repository pattern for data access

### Authentication

- JWT Access Tokens
- HTTP-only Cookies
- JwtAuthGuard for protected routes

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MVP Scope First | ✅ PASS | Feature directly supports PRD requirement |
| II. Specification Before Implementation | ✅ PASS | Spec approved, plan in progress |
| III. Feature-Oriented Modular Architecture | ✅ PASS | Will create snippet/ module |
| IV. Security by Default | ✅ PASS | Ownership enforcement, authentication required |
| V. Data Integrity First | ✅ PASS | Entities will define keys, constraints, indexes |
| VI. Quality Before Completion | ✅ PASS | Will include tests, documentation |
| VII. Portfolio-Quality Engineering | ✅ PASS | Readability, maintainability prioritized |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **TypeORM Entity Relationships**: Best practices for many-to-many relationships with Tags
2. **NestJS Module Structure**: Feature-first module organization patterns
3. **Ownership Enforcement Patterns**: Service-layer ownership verification
4. **Structured Error Responses**: NestJS exception filters for consistent error format

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model

→ See `data-model.md`

### API Contracts

→ See `contracts/snippet-api.md`

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Module Structure

```
src/snippet/
├── snippet.module.ts
├── snippet.controller.ts
├── snippet.service.ts
│
├── dto/
│   ├── create-snippet.dto.ts
│   ├── update-snippet.dto.ts
│   └── snippet-response.dto.ts
│
├── entities/
│   ├── snippet.entity.ts
│   └── tag.entity.ts
│
├── services/
│   ├── create-snippet.service.ts
│   ├── find-snippet.service.ts
│   ├── update-snippet.service.ts
│   └── delete-snippet.service.ts
│
├── guards/
│   └── snippet-ownership.guard.ts
│
├── interceptors/
│   └── snippet-logging.interceptor.ts
│
└── *.spec.ts
```

### Implementation Order

| Step | Task | Dependencies |
|------|------|--------------|
| 1 | Create Tag entity | None |
| 2 | Create Snippet entity | Tag entity |
| 3 | Create DTOs | None |
| 4 | Create SnippetModule | Entities, DTOs |
| 5 | Create FindSnippetService | Snippet entity |
| 6 | Create CreateSnippetService | Snippet entity, Tag entity |
| 7 | Create UpdateSnippetService | Snippet entity, Tag entity |
| 8 | Create DeleteSnippetService | Snippet entity |
| 9 | Create SnippetService (orchestrator) | All services |
| 10 | Create SnippetController | SnippetService |
| 11 | Create OwnershipGuard | None |
| 12 | Create LoggingInterceptor | None |
| 13 | Register module in AppModule | SnippetModule |
| 14 | Write unit tests | All components |
| 15 | Write integration tests | All components |
| 16 | Update Swagger documentation | Controller |

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Tag creation | Auto-create on snippet create/update | Simplifies UX, no separate tag management |
| Ownership check | Service layer | Constitution requires service-layer enforcement |
| Error response for unauthorized | HTTP 404 | Prevents resource enumeration |
| Concurrent edits | Last-write-wins | MVP simplicity, no locking overhead |
| Logging scope | Create, update, delete + errors | Significant operations only |

---

## Gates

### Pre-Implementation Gate

- [ ] Specification approved
- [ ] Implementation plan approved
- [ ] Data model reviewed
- [ ] API contracts defined
- [ ] Constitution check passed

### Post-Implementation Gate

- [ ] All acceptance criteria satisfied
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] No security vulnerabilities
- [ ] Documentation updated
- [ ] Code review completed
