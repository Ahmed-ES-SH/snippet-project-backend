# Data Model: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
**Created**: 2026-07-19

---

## Overview

This feature introduces **no new persistent entities**. It extends the query surface of the existing `Snippet` / `Tag` model (defined in `001-snippet-management`). The only new "model" is the **query contract** (`FindSnippetsQueryDto`) and the unchanged response envelope (`SnippetsResponse`).

Existing entities are reused as-is:

- `Snippet` (`snippets` table) — fields: `id`, `title`, `description`, `sourceCode`, `language`, `visibility`, `favorite`, `ownerId`, `createdAt`, `updatedAt`; ManyToMany `tags`.
- `Tag` (`tags` table) — `id`, `name`; junction `snippet_tags`.

---

## Query Model (FindSnippetsQueryDto)

| Field | Type | Required | Default | Validation | Notes |
|-------|------|----------|---------|------------|-------|
| page | integer | No | 1 | `@IsInt() @Min(1)` | Page number |
| limit | integer | No | 20 | `@IsInt() @Min(1) @Max(100)` | Items per page (preserves existing code; PRD default is 12 — see spec Assumptions) |
| search | string | No | — | `@IsString()`, trimmed; empty → skipped | Free text across title/description/language/tag.name |
| language | string[] | No | — | `@IsArray() @IsString({each:true})` | Exact, case-insensitive `IN`; OR within facet |
| tags | string[] | No | — | `@IsArray() @IsString({each:true})` | Case-insensitive match; OR within facet (≥1) |
| visibility | enum | No | `all` | `@IsIn(['all','public','private'])` | `all` = no restriction |
| favoritesOnly | boolean | No | false | `@IsBoolean()` (transform `'true'`) | Restricts to `favorite = true` |
| sortBy | enum | No | `createdAt` | `@IsIn(['createdAt','updatedAt','title'])` | Maps PRD sort presets |
| sortOrder | enum | No | `DESC` | `@IsIn(['ASC','DESC'])` | |

### Multi-value normalization (`parseMulti`)

Accepts comma-separated (`tags=react,hooks`) or repeated (`tags=react&tags=hooks`); always produces a trimmed string array. Empty/whitespace-only input → `undefined` (filter skipped).

### Sort preset mapping (PRD §15.4 → backend)

| PRD Preset | sortBy | sortOrder |
|------------|--------|-----------|
| Newest first (default) | `createdAt` | `DESC` |
| Oldest first | `createdAt` | `ASC` |
| Recently updated | `updatedAt` | `DESC` |
| Title A–Z | `title` | `ASC` |

---

## Response Model (SnippetsResponse)

Unchanged from `001-snippet-management`:

```json
{
  "data": [ /* Snippet with nested tags */ ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

- `total` = distinct snippet count matching the query (not inflated by tag join).
- Empty result → `data: []`, `total: 0`, HTTP 200 (never 404).

---

## Validation Rules (from Requirements)

- Invalid enum (`sortBy`, `sortOrder`, `visibility`) → HTTP 400 with `{ field, message }`.
- Out-of-range `page`/`limit` → HTTP 400.
- Non-boolean `favoritesOnly` → HTTP 400.
- `ownerId` is always injected from JWT — never a query field.

---

## Indexes Leveraged

- `IDX_snippet_owner` on `ownerId` — ownership scoping.
- `snippet_tags` junction — tag join.
- (Recommended, optional) trigram/GIN index on `title`/`description` for search scale-up; not required for correctness.
