# Quickstart: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
**Created**: 2026-07-19

---

## Overview

Extend `GET /api/v1/snippets` with full-text search, faceted filters (language, tags, visibility, favorites), sorting, and pagination. This reuses the existing `snippet/` module — no new entities or modules.

---

## Prerequisites

- NestJS 11 + TypeORM + PostgreSQL (existing project)
- Authenticated user (existing JWT auth)
- Existing `Snippet`, `Tag` entities and `FindSnippetService` / `FindSnippetsQueryDto`

---

## Files to Change

| File | Change |
|------|--------|
| `src/snippet/dto/find-snippets-query.dto.ts` | Add `search`, `language[]`, `tags[]`, `visibility`, `favoritesOnly`; add `parseMulti` transform |
| `src/snippet/services/find-snippet.service.ts` | Replace `findAndCount` with `QueryBuilder` (join tags, ownership, search, facets, sort, distinct count, pagination) |
| `src/snippet/snippet.controller.ts` | Add Swagger `@ApiQuery` / doc updates for new params (logic unchanged) |
| `src/snippet/services/find-snippet.service.spec.ts` | Cover new query logic (repo mocked) |
| `src/snippet/snippet.controller.spec.ts` | Cover validation 400s and 401 |

---

## Implementation Snapshot

```ts
// find-snippet.service.ts (core)
const qb = this.snippetRepository.createQueryBuilder('snippet')
  .leftJoin('snippet.tags', 'tag');

qb.andWhere('snippet.ownerId = :ownerId', { ownerId });

if (search) {
  search.split(/\s+/).filter(Boolean).forEach((tok, i) => {
    const p = `s${i}`;
    qb.andWhere(
      `(snippet.title ILIKE :${p} OR snippet.description ILIKE :${p}
        OR snippet.language ILIKE :${p} OR tag.name ILIKE :${p})`,
      { [p]: `%${tok}%` },
    );
  });
}
if (language?.length) {
  qb.andWhere('LOWER(snippet.language) IN (:...langs)', {
    langs: language.map((l) => l.toLowerCase()),
  });
}
if (tags?.length) {
  qb.andWhere('tag.name ILIKE ANY(:tagNames)', { tagNames: tags });
}
if (visibility !== 'all') qb.andWhere('snippet.visibility = :v', { v: visibility });
if (favoritesOnly) qb.andWhere('snippet.favorite = TRUE');

qb.orderBy(`snippet.${sortBy}`, sortOrder)
  .skip((page - 1) * limit)
  .take(limit);

const total = await qb.getCount();
const data = await qb.distinct(true).getMany();

return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
```

---

## Validation Rules (auto via global ValidationPipe)

- `sortBy` ∈ `createdAt|updatedAt|title`
- `sortOrder` ∈ `ASC|DESC`
- `visibility` ∈ `all|public|private`
- `page` ≥ 1, `limit` 1–100
- `favoritesOnly` must parse to boolean
- Invalid → HTTP 400 with `{ field, message }`

---

## Tests to Write

- Unit: DTO parsing (comma-separated → array, empty search skipped, invalid enum fails).
- Unit: `FindSnippetService` (mocked repo) asserts correct `andWhere` conditions per filter and distinct count.
- Integration: combined search + filters + sort + pagination returns owner-scoped, correctly-ordered, paginated results; 400 on bad enum; 200 empty on no match; 401 when unauthenticated.

---

## Verify

```bash
pnpm lint
pnpm typecheck        # or: npx tsc --noEmit
pnpm test
```

Swagger available at `/docs` — confirm new query params appear on `GET /api/v1/snippets`.

---

## Notes

- No schema migration required (no new columns/tables).
- No new infrastructure (no search service / external index).
- `ownerId` always from JWT; never from query.
- Empty results → 200 + empty array (never 404).
