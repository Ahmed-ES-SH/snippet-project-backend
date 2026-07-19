# Data Model: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Created**: 2026-07-19

> This is a **test-layer** feature. The production data model is owned by specs `001`–`005`. This document records the entities *under test* and the shape of the **test fixtures** used by the suite.

---

## Entities Under Test (from 001–005)

### Snippet

| Field | Type | Notes |
|-------|------|-------|
| id | UUID | PK, system-generated |
| title | VARCHAR(255) | NOT NULL |
| description | TEXT | NULLABLE |
| sourceCode | TEXT | NOT NULL |
| language | VARCHAR(100) | NULLABLE |
| visibility | ENUM('public','private') | NOT NULL, DEFAULT 'private' |
| favorite | BOOLEAN | NOT NULL, DEFAULT false |
| ownerId | UUID | FK → user.id, NOT NULL |
| shareSlug | VARCHAR | NULLABLE, UNIQUE — set on first publish (004) |
| createdAt | TIMESTAMP | NOT NULL |
| updatedAt | TIMESTAMP | NOT NULL |

**State transition under test** (visibility → slug):
- `private → public` (first time, `shareSlug` null): generate URL-safe slug (idempotent, length 10).
- `public → public` (already has slug): keep existing slug.
- `public → private`: keep `shareSlug` (retained, not cleared); public route returns 404.
- `private → public` (slug retained): reuse existing slug.

### Tag

| Field | Type | Notes |
|-------|------|-------|
| id | UUID | PK |
| name | VARCHAR(100) | NOT NULL, UNIQUE |

Many-to-Many with Snippet (junction `snippet_tags`).

### Dashboard Aggregate (005)

| Field | Type | Notes |
|-------|------|-------|
| totalCount | number | owner's total snippets |
| publicCount | number | visibility = public |
| privateCount | number | visibility = private |
| favoriteCount | number | favorite = true |
| topLanguages | { language: string; count: number }[] | sorted desc, max 10, null excluded |
| topTags | { tag: string; count: number }[] | sorted desc |
| recentActivity | Snippet[] | most recent first |

---

## Test Fixture Model

Factories produce plain objects / entity instances with defaults overridable per test.

### `makeUser(overrides?)`
- `id: UUID`, `email`, `isActive`, `emailVerified` — enough to satisfy ownership/guard context.

### `makeSnippet(overrides?)`
- Returns a Snippet with all required fields populated and sensible defaults (`visibility: 'private'`, `favorite: false`).
- Optional `tags` array, `shareSlug`, explicit `ownerId`.

### `makeTag(overrides?)`
- Returns a Tag with `name` defaulting to a unique label.

### `makeDashboardInput(snippets: Snippet[])`
- Helper that wraps a set of owner snippets for `DashboardService` aggregation tests.

### Fixture Rules
- Each test builds its own fixtures (no shared mutable state).
- Owner vs non-owner fixtures are distinct `userId`s to validate ownership isolation.
- Slugs in fixtures are unique to avoid false collisions in slug-uniqueness tests.
