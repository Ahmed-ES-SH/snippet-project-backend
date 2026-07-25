# Implementation Plan: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19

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
| Auth | JWT (HTTP-only cookie) + global `JwtAuthGuard` | Project standard (Constitution) |
| Testing | Jest | Project standard (Constitution) |

### Architecture Pattern

Feature-first modular architecture. This feature **extends** the existing `snippet/` module in place (no new module boundary):

- `Snippet` entity gains a nullable, unique `shareSlug` column.
- `UpdateSnippetService` (already transactional) detects a `private → public` transition with a null `shareSlug` and generates + persists the slug within the same transaction.
- A new `PublicSnippetController` at `public/snippets` (route → `/api/v1/public/snippets/:slug`) is **unauthenticated** via the existing `@Public()` decorator (global `JwtAuthGuard` is bypassed).
- A new `PublicSnippetService` performs the slug lookup (visibility = `public` only) and returns a dedicated `PublicSnippetResponseDto`.
- `SnippetResponseDto` (owner view) gains an optional `shareSlug` so the owner can obtain the share URL.
- A new DB migration adds the `shareSlug` column + unique index.

### Authentication

- Private snippet API: protected by global `JwtAuthGuard`; ownership enforced by `SnippetOwnershipGuard` (unchanged).
- Public read endpoint: decorated with `@Public()` → bypasses `JwtAuthGuard`. No cookie/bearer required.
- `ownerId` for mutations is injected from JWT — never from client input.

### Open Unknowns (NEEDS CLARIFICATION)

None. The two decision points (owner identity hidden on public response; random opaque slug + unique constraint + bounded retry) were resolved during `/speckit.clarify` and recorded in the spec's Clarifications section.

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MVP Scope First | ✅ PASS | Narrowly scoped to public sharing; no social/analytics/collaboration; no scope creep |
| II. Specification Before Implementation | ✅ PASS | Spec + Clarifications approved; plan in progress |
| III. Feature-Oriented Modular Architecture | ✅ PASS | Extends existing `snippet/` module; new controller/service co-located; business logic in services |
| IV. Security by Default | ✅ PASS | Public endpoint returns minimum info only (no owner identity, id, or favorite); 404 hides existence; `@Public()` is explicit and narrow |
| V. Data Integrity First | ✅ PASS | `shareSlug` has unique constraint + index; FK/relationships unchanged; migration-based schema change |
| VI. Quality Before Completion | ✅ PASS | Unit + integration tests + Swagger updates included in plan |
| VII. Portfolio-Quality Engineering | ✅ PASS | Read-only public surface, stable slug, backward-compatible owner DTO change, documented design |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **Stable, unguessable slug generation** — `crypto.randomBytes` / `randomUUID` based base62/URL-safe encoding; length vs collision/enumeration tradeoff.
2. **TypeORM unique constraint + collision handling** — column `@Index({ unique: true })`, catching unique-violation errors inside a transaction and retrying with a fresh slug up to a bounded count.
3. **Bypassing the global `JwtAuthGuard`** — using the existing `@Public()` (`IS_PUBLIC_KEY`) decorator on the public controller so the route is unauthenticated while the guard stays global.
4. **404-without-leak semantics** — single generic `NotFoundException` for private/deleted/unknown slugs; no differential timing or messages.
5. **Migration pattern** — adding a nullable unique-indexed column alongside the existing `InitialMigration` using a new timestamped migration file.

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model

→ See `data-model.md`

### API Contracts

→ See `contracts/snippet-public-api.md`

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Module Structure (extended)

```
src/
├── database/migrations/
│   └── <timestamp>-AddShareSlug.ts            # NEW: add shareSlug column + unique index
└── snippet/
    ├── snippet.controller.ts                  # unchanged (visibility toggle already here)
    ├── snippet.controller.spec.ts             # EXTEND: assert owner response includes shareSlug once published
    ├── public-snippet.controller.ts           # NEW: GET /api/v1/public/snippets/:slug (unauthenticated)
    ├── public-snippet.controller.spec.ts      # NEW
    ├── dto/
    │   ├── snippet-response.dto.ts            # EXTEND: add optional shareSlug
    │   ├── snippet-response.dto.spec.ts       # EXTEND: shareSlug serialization
    │   └── public-snippet-response.dto.ts     # NEW: public-safe projection
    ├── services/
    │   ├── update-snippet.service.ts          # EXTEND: generate shareSlug on private→public transition
    │   ├── update-snippet.service.spec.ts     # EXTEND: slug generation / idempotency / retention
    │   ├── public-snippet.service.ts          # NEW: findBySlug (public only)
    │   └── public-snippet.service.spec.ts     # NEW: 404 cases
    ├── share-slug.generator.ts                # NEW: crypto-based slug generator (provider/util)
    ├── share-slug.generator.spec.ts           # NEW
    └── entities/snippet.entity.ts             # EXTEND: add shareSlug column + unique index
```

> New files are confined to the `snippet/` module. The only cross-cutting change is the migration and the additive `shareSlug` field on `SnippetResponseDto` (backward compatible).

### Implementation Order

| Step | Task | Dependencies |
|------|------|--------------|
| 1 | Add `shareSlug` column (nullable, unique index) to `Snippet` entity | None |
| 2 | Create migration `<timestamp>-AddShareSlug` (add column + unique index) | Step 1 |
| 3 | Implement `ShareSlugGenerator` (crypto random, URL-safe, length 10) | None |
| 4 | Extend `UpdateSnippetService.update`: on `visibility` transition to `public` with null `shareSlug`, generate + assign within the existing transaction; retry on unique violation (bounded); keep slug on unpublish | Step 1, 3 |
| 5 | Create `PublicSnippetResponseDto` (public-safe fields only) | Step 1 |
| 6 | Implement `PublicSnippetService.findBySlug(slug)`: `WHERE shareSlug = :slug AND visibility = 'public'`; `null` → `NotFoundException` (404) | Step 5 |
| 7 | Create `PublicSnippetController` `@Controller('public/snippets')` with `@Public()` + `@Get(':slug')` returning `PublicSnippetResponseDto` | Step 5, 6 |
| 8 | Register `PublicSnippetController`, `PublicSnippetService`, `ShareSlugGenerator` in `SnippetModule` | Step 4, 7 |
| 9 | Add `shareSlug?: string \| null` to `SnippetResponseDto` (owner view) | Step 1 |
| 10 | Update `snippet.controller.spec.ts` + `snippet-response.dto.spec.ts` for `shareSlug` | Step 9 |
| 11 | Update `update-snippet.service.spec.ts` for slug generation/idempotency/retention + `public-snippet.*.spec.ts` | Step 4, 7 |
| 12 | Run lint + typecheck + tests | All |
| 13 | Verify Swagger at `/docs`: new public endpoint (no auth) + `shareSlug` on owner response | Step 8, 9 |

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Slug generation | `crypto.randomBytes` → base62, 10 chars, lowercase | Opaque, unguessable (prevents enumeration); matches clarified Option A |
| Slug lifetime | Generated once; preserved across toggles; never regenerated | Stable share links; PRD + clarified requirement |
| Publish trigger | `visibility` transition `private → public` with null `shareSlug` | No separate endpoint; PRD Section 20 |
| Collision handling | Unique constraint + bounded retry (≤5); exhaust → server error | Guarantees uniqueness; retry is safety net only |
| Public auth | `@Public()` decorator on the public controller | Bypasses global `JwtAuthGuard` narrowly; no cookie needed |
| 404 behavior | Single `NotFoundException` for private/deleted/unknown | Never reveals existence (Constitution IV) |
| Public DTO | `shareSlug, title, description, language, sourceCode, tags(names), createdAt` | Excludes `id`, `ownerId`, `favorite`, `updatedAt`, owner identity (clarified Option A) |
| Owner DTO | Add optional `shareSlug` | Lets owner retrieve the share URL; backward compatible |
| Soft-delete (future) | Not present today; if added, unique index must be scoped so deleted slugs free up | Documented assumption; hard-delete today frees slug naturally |

---

## Gates

### Pre-Implementation Gate

- [ ] Specification approved
- [ ] Clarifications resolved
- [ ] Implementation plan approved
- [ ] Data model reviewed
- [ ] API contracts defined
- [ ] Constitution check passed

### Post-Implementation Gate

- [ ] All acceptance criteria satisfied
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] No security vulnerabilities (owner identity not leaked; 404 hides existence; parameterized queries)
- [ ] Swagger documentation updated
- [ ] Code review completed
