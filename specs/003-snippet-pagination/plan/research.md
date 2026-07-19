# Research: Snippet Pagination

**Feature**: 003-snippet-pagination
**Created**: 2026-07-19

---

## 1. TypeORM Pagination Semantics (`findAndCount` / `QueryBuilder`)

### Decision
Use `skip = (page - 1) * limit` and `take = limit` for offset paging, and derive `total` from the count portion of `findAndCount` (or a distinct count when a `QueryBuilder` join is present per `002`).

### Rationale
- `skip`/`take` is the standard TypeORM offset-pagination idiom and maps directly to `page`/`limit`.
- The count returned alongside the page slice is the source of truth for `meta.total` and `meta.totalPages`.
- Paging is applied **after** all filters/sorts, so a given page always returns the correct ordered slice.

### Implementation Sketch
```ts
const [data, total] = await this.snippetRepository.findAndCount({
  where: { ownerId },
  relations: { tags: true },
  order,
  skip: (page - 1) * limit,
  take: limit,
});
```

### Alternatives Considered
- **Cursor / keyset pagination**: Rejected — spec is explicitly offset-based (Out of Scope in spec). Offset paging is sufficient for the bounded personal snippet libraries this product targets and keeps the `page`/`limit` contract stable.
- **Manual `LIMIT/OFFSET` SQL**: Rejected — `findAndCount`/`QueryBuilder` is the project-standard, safer abstraction.

---

## 2. Distinct Count Correctness with Tag Joins

### Decision
Compute `total` as a **distinct** snippet count so the `leftJoin('snippet.tags')` introduced by the search feature (`002`) does not inflate the row count.

### Rationale
When `002` adds tag-based search/filter, a snippet with N matching tags can produce N joined rows. A naive count over-counts `total`, corrupting `totalPages`, `hasNextPage`, and `hasPreviousPage`. A distinct count on `snippet.id` keeps pagination math correct regardless of how many tags a snippet has.

### Implementation
- Today (no tag filter): `findAndCount` count is already correct (relations are loaded via separate queries, not an inflating join).
- When `002`'s `QueryBuilder` path is active: use `qb.distinct(true)` for the page fetch and a distinct id count for `total`.

```ts
const total = await qb.getCount();         // distinct id count
const data = await qb.distinct(true).getMany();
```

### Alternatives Considered
- **Naive `getCount()` on joined builder**: Rejected — inflates `total`.
- **Subquery for ids then count**: More complex; `distinct(true)` is sufficient and cleaner.

---

## 3. class-validator Bounds for Paging

### Decision
Keep the existing `FindSnippetsQueryDto` validation: `@Transform(({value}) => Number(value))` + `@IsInt()` + `@Min(1)` for `page`, plus `@Max(100)` for `limit`.

### Rationale
- `@Transform(Number)` coerces query-string strings (`"2"`) to numbers; non-numeric (`"abc"`) becomes `NaN`, which `@IsInt()` rejects → HTTP 400.
- `@IsInt()` rejects fractional values (`1.5`) and negative/zero via `@Min(1)`.
- `@Max(100)` enforces the hard page-size ceiling.
- The global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) returns the project-standard 400 structure automatically, before the handler runs.

### Alternatives Considered
- **Custom controller parsing**: Rejected — duplicates validation, breaks consistency with Constitution IV.
- **`@IsPositive()` instead of `@Min(1)`**: Functionally similar; `@Min(1)` is already in the shipped DTO, so it is preserved for compatibility.

---

## 4. Pagination Metadata Contract Stability

### Decision
Extend the shared `PaginationMetaDto` (in `src/common/dto`) by **adding** `hasNextPage: boolean` and `hasPreviousPage: boolean`. Existing fields (`page`, `limit`, `total`, `totalPages`) are unchanged in name, type, and meaning.

### Rationale
- The DTO is shared across paginated endpoints; adding fields is backward compatible — existing consumers that read only the old fields keep working.
- `SnippetsResponseDto` already embeds `PaginationMetaDto`, so it gains the flags automatically.
- The `SnippetsResponse` interface is updated for type parity only (no behavior change).

### Alternatives Considered
- **New `PaginatedMetaV2` DTO**: Rejected — unnecessary versioning churn; additive change is cleaner and matches "keep compatibility" requirement.
- **Nullable `nextPage`/`prevPage` numbers**: Rejected — booleans are simpler for the frontend to drive disabled/enabled button state and avoid nullable-number ambiguity.

---

## 5. Out-of-Range Page Handling

### Decision
When the requested `page` exceeds `totalPages` (and `totalPages > 0`), return HTTP 200 with an empty `data` array and a `meta` block whose `page` echoes the requested value and whose `hasNextPage`/`hasPreviousPage` are derived from the (requested) `page` and the real `totalPages`.

### Rationale
- The repository returns an empty array when `skip` is past the end; no special error is warranted.
- Returning 200 (not 400/404) keeps the contract stable and lets the frontend reconcile via `meta` rather than catching errors.
- `hasNextPage = page < totalPages` → `false`; `hasPreviousPage = page > 1` → `true`, which is the correct, predictable state for an over-scrolled client.

### Alternatives Considered
- **HTTP 400 for out-of-range page**: Rejected — `page` is type/range valid (≥1); the value being "too high" is a normal pagination edge, not invalid input.
- **Clamp `page` to `totalPages`**: Rejected — echoing the requested page is more transparent and lets the client detect it scrolled past the end.
