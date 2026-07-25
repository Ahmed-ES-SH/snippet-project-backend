# Quickstart: Snippet Pagination

**Feature**: 003-snippet-pagination
**Created**: 2026-07-19

---

## Overview

Extend the `GET /api/v1/snippets` list endpoint with a stable, frontend-friendly pagination `meta` block. This reuses the existing `snippet/` module and the shared `PaginationMetaDto` — no new entities, no new query parameters, no new infrastructure.

---

## Prerequisites

- NestJS 11 + TypeORM + PostgreSQL (existing project)
- Authenticated user (existing JWT auth)
- Existing `Snippet`, `Tag` entities, `FindSnippetService`, `FindSnippetsQueryDto`, and `PaginationMetaDto`

---

## Files to Change

| File | Change |
|------|--------|
| `src/common/dto/pagination-meta.dto.ts` | Add `hasNextPage: boolean` and `hasPreviousPage: boolean` (+ `@ApiProperty`) |
| `src/snippet/interfaces/snippets-response.interface.ts` | Add `hasNextPage` / `hasPreviousPage` to `meta` for type parity |
| `src/snippet/services/find-snippet.service.ts` | Derive `totalPages`, `hasNextPage`, `hasPreviousPage` in `meta` assembly |
| `src/snippet/services/find-snippet.service.spec.ts` | Cover `meta` derivation (repo mocked) |
| `src/snippet/snippet.controller.spec.ts` | Cover pagination edge cases (empty, out-of-range, flags) |

> `FindSnippetsQueryDto` (`page`/`limit`) is **unchanged** — already validated. `SnippetController.findAll` is **unchanged** — already delegates.

---

## Implementation Snapshot

```ts
// pagination-meta.dto.ts (extended)
export class PaginationMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;

  @ApiProperty({ description: 'Whether a next page is available', example: true })
  hasNextPage: boolean;

  @ApiProperty({ description: 'Whether a previous page is available', example: false })
  hasPreviousPage: boolean;
}
```

```ts
// find-snippet.service.ts (meta assembly)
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
```

> When the `002` search path switches to a `QueryBuilder` with a tag join, replace `findAndCount` with a distinct id count for `total` so tag joins do not inflate the page math. The `meta` derivation is identical.

---

## Validation Rules (auto via global ValidationPipe)

- `page` ≥ 1, integer → else HTTP 400 `{ field: "page", ... }`
- `limit` 1–100, integer → else HTTP 400 `{ field: "limit", ... }`
- Non-numeric strings (`page=abc`) → `Number()` yields `NaN` → `@IsInt()` fails → 400
- Invalid paging → 400 **before** any DB query

---

## Tests to Write

- Unit — `FindSnippetsQueryDto` (paging only): default `page=1`/`limit=20`; `limit=0`/`101` fail; `page=0`/`abc`/`1.5` fail.
- Unit — `FindSnippetService` (mocked repo): correct `skip`/`take`; `meta` consistency (`hasNextPage === page < totalPages`, `hasPreviousPage === page > 1`); `total=0` → `totalPages=0`, both flags `false`; out-of-range `page` → empty `data`, accurate `meta`.
- Integration — `GET /api/v1/snippets`: default → full `meta`; `?page=2&limit=5` → correct slice + flags; `?limit=101` / `?page=0` → 400; empty dataset → 200 + `total:0`; `?page=999` with data → 200 + empty `data` + `hasNextPage:false`; unauthenticated → 401.

---

## Verify

```bash
pnpm lint
pnpm typecheck        # or: npx tsc --noEmit
pnpm test
```

Swagger available at `/docs` — confirm the extended `meta` shape (with `hasNextPage` / `hasPreviousPage`) appears on `GET /api/v1/snippets`.

---

## Notes

- No schema migration required (no new columns/tables).
- Additive, backward-compatible DTO change — existing consumers keep working.
- `ownerId` always from JWT; never from query.
- Empty / out-of-range results → 200 + empty array (never 404 / never 400 for range).
- `AGENTS.md` documents `limit = 10`; the live endpoint defaults to `20`. This plan preserves `20` for compatibility and recommends a follow-up doc fix to `AGENTS.md`.
