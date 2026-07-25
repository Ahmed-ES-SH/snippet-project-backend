# Data Model: Snippet Pagination

**Feature**: 003-snippet-pagination
**Created**: 2026-07-19

---

## Overview

This feature introduces **no new persistent entities and no new query parameters**. It extends the response **metadata** shape of the existing `Snippet` list endpoint. The only new "model" surface is the extended `PaginationMetaDto` plus the matching `SnippetsResponse` interface fields.

Existing entities are reused as-is:

- `Snippet` (`snippets` table) — fields: `id`, `title`, `description`, `sourceCode`, `language`, `visibility`, `favorite`, `ownerId`, `createdAt`, `updatedAt`; ManyToMany `tags`.
- `Tag` (`tags` table) — `id`, `name`; junction `snippet_tags`.

---

## Query Model (FindSnippetsQueryDto — unchanged)

Paging parameters are already defined and validated in the shipped DTO; this feature preserves them.

| Field | Type | Required | Default | Validation | Notes |
|-------|------|----------|---------|------------|-------|
| page | integer | No | 1 | `@IsInt() @Min(1)` (+ `@Transform(Number)`) | Page number ≥ 1 |
| limit | integer | No | 20 | `@IsInt() @Min(1) @Max(100)` (+ `@Transform(Number)`) | Items per page (1–100) |

> `limit` default is `20` to preserve compatibility with the live endpoint (see spec Assumptions re: `AGENTS.md` doc drift). Search/filter/sort fields are owned by `002-snippet-search-query-engine` and compose transparently.

---

## Response Metadata Model (PaginationMetaDto — EXTENDED)

The shared `src/common/dto/pagination-meta.dto.ts` gains two boolean fields. All existing fields are preserved with identical name/type/meaning.

| Field | Type | Source | Notes |
|-------|------|--------|-------|
| page | number | echoed request `page` | Current page number as requested (even if out-of-range) |
| limit | number | echoed request `limit` | Page size actually applied |
| total | number | repository count | Total matching items (distinct) across all pages |
| totalPages | number | `total === 0 ? 0 : Math.ceil(total / limit)` | Total number of pages |
| hasNextPage | boolean | `page < totalPages` | **NEW** — whether a next page exists |
| hasPreviousPage | boolean | `page > 1` | **NEW** — whether a previous page exists |

### Derivation Rules (applied in `FindSnippetService.findAll`)

- `totalPages = total === 0 ? 0 : Math.ceil(total / limit)`
- `hasNextPage = page < totalPages`
- `hasPreviousPage = page > 1`
- Consistency invariant: `hasNextPage === (page < totalPages)` and `hasPreviousPage === (page > 1)` always hold.

### Interface Parity

`src/snippet/interfaces/snippets-response.interface.ts` `SnippetsResponse.meta` is updated to include `hasNextPage` and `hasPreviousPage` (types only; no behavior change).

---

## Full Response Envelope (SnippetsResponse — unchanged shape, extended meta)

```json
{
  "data": [ /* Snippet with nested tags */ ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

---

## Validation Rules (from Requirements)

- Non-numeric / non-integer / out-of-range `page` (e.g., `abc`, `1.5`, `0`) → HTTP 400 with `{ field: "page", message: "..." }`.
- `limit` < 1 or > 100 (e.g., `0`, `101`) → HTTP 400 with `{ field: "limit", message: "..." }`.
- Invalid paging returns 400 **before** any database query (global `ValidationPipe`).
- `ownerId` is always injected from JWT — never a query field.

---

## Edge-State Matrix (meta values)

| Scenario | page | total | totalPages | hasNextPage | hasPreviousPage |
|----------|------|-------|------------|-------------|-----------------|
| Empty result | 1 | 0 | 0 | false | false |
| Exactly one page | 1 | 20 | 1 | false | false |
| First of many | 1 | 45 | 3 | true | false |
| Middle | 2 | 45 | 3 | true | true |
| Last | 3 | 45 | 3 | false | true |
| Out-of-range | 99 | 45 | 3 | false | true |

---

## Indexes Leveraged

- `IDX_snippet_owner` on `ownerId` — ownership scoping (unchanged).
- (Recommended, optional per `002`) trigram/GIN index on `title`/`description` — search scale-up only; not required for pagination correctness.
