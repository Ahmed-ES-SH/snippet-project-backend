# Snippet Pagination Specification

**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Feature Directory**: specs/003-snippet-pagination

---

## Overview

This feature defines a **stable, predictable pagination contract** for the existing `GET /api/v1/snippets` endpoint (the authenticated Snippet List). It is narrowly scoped to pagination behavior and does not redesign the list endpoint, search, filtering, or sorting — those are owned by `specs/002-snippet-search-query-engine` and the base CRUD work in `specs/001-snippet-management`.

The goal is to make paging explicit and frontend-friendly:

- Clear `page` / `limit` query parameters with safe defaults and hard maximums.
- Consistent, documented validation errors when paging parameters are invalid.
- A response `meta` object that always reports **total items**, **total pages**, **current page**, **page size**, and **whether a next / previous page exists**.
- Deterministic behavior on empty result sets and out-of-range page numbers (no errors, no surprises).
- Seamless composition with search, filtering, and sorting — pagination is applied last, on top of any other query constraints, without altering them.

This spec extends the existing `PaginationMetaDto` by adding next/previous availability flags while preserving every existing field, so the contract stays backward compatible.

---

## Clarifications

### Session 2026-07-19

- Q: How should next/previous availability be represented in `meta`? → A: As two boolean flags `hasNextPage` and `hasPreviousPage`. This is the most stable, frontend-friendly shape (no nullable page numbers, no inferred links) and is added alongside the existing `page` / `limit` / `total` / `totalPages` fields. (Reflected in Requirement 4 and Technical Design.)
- Q: What is the canonical default `limit`? → A: `20`, matching the already-shipped `FindSnippetsQueryDto` and `PaginationMetaDto` example. NOTE: `AGENTS.md` documents a default `limit` of `10`; this spec follows the implemented default (`20`) to preserve compatibility with the live endpoint and flags the doc drift in Assumptions. (Reflected in Requirement 2.)

---

## User Scenarios & Testing

### Primary User Scenario

1. Authenticated user opens their Snippets List.
2. The backend returns the first page (`page=1`) with a default page size and a `meta` block describing the full result set.
3. User clicks "Next page"; the client requests `page=2` and receives the next slice plus updated `meta`.
4. The "Next"/"Previous" buttons are enabled/disabled based purely on `meta.hasNextPage` / `meta.hasPreviousPage`, without the client computing page math.

### Alternate Scenarios

- **Default request**: User calls `GET /api/v1/snippets` with no paging params; receives `page=1`, `limit=20`, and accurate `meta`.
- **Small result set fits one page**: `total <= limit` → `totalPages = 1`, `hasNextPage = false`, `hasPreviousPage = false`.
- **Empty result set**: Zero snippets match → HTTP 200 with `data = []`, `total = 0`, `totalPages = 0`, `hasNextPage = false`, `hasPreviousPage = false` (never 404).
- **Out-of-range page**: User requests `page = 999` when only 3 pages exist → HTTP 200 with `data = []` and correct `meta` (`page` echoes the requested value, `hasNextPage = false`, `hasPreviousPage = true`). No error.
- **Page beyond a changing dataset**: Newest-first sort; items inserted/deleted between requests → paging stays deterministic per request (the requested page is always evaluated against the current filtered total); the client uses `meta` to reconcile, not assumptions.
- **Invalid paging input**: User sends `page=0`, `page=abc`, `limit=0`, or `limit=500` → HTTP 400 with a structured, field-level error (never a 200 with empty data).
- **Combined with search/filter/sort**: User searches `react`, filters `visibility=public`, sorts `title ASC`, and pages → pagination is applied on the already-filtered/sorted result; `total` and `totalPages` reflect only the matching set.

### Testing Scenarios

- Default query yields `page=1`, `limit=20`, `totalPages` derived from total.
- `limit` over maximum (e.g., `101`) and under minimum (`0`) are rejected with 400.
- `page` below minimum (`0`) and non-numeric (`abc`) are rejected with 400.
- Valid `page` / `limit` inside bounds produce correct `skip`/`take` offsets.
- `meta` always contains `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`.
- `hasNextPage` is `true` exactly when `page < totalPages`; `false` otherwise.
- `hasPreviousPage` is `true` exactly when `page > 1`; `false` otherwise.
- `totalPages = 0` only when `total = 0`; otherwise `totalPages >= 1`.
- `total` reflects the count of items matching **all** active search/filter/sort constraints (not inflated).
- Out-of-range `page` returns HTTP 200 with empty `data` and accurate `meta`.
- Empty overall result returns HTTP 200 with `data = []` and `total = 0`, never 404.
- Paging composes with search, language/tag/visibility/favorites filters, and sorting without altering their semantics.

---

## Functional Requirements

### Requirement 1: Paging Query Parameters

**Description**: The list endpoint accepts `page` and `limit` query parameters that control which slice of the result set is returned.
**Priority**: Must

#### Acceptance Criteria

- [ ] `page` is an integer ≥ 1 (default `1` when omitted).
- [ ] `limit` is an integer within `1–100` (default `20` when omitted).
- [ ] Both parameters are optional; omitting them yields the default first page at the default size.
- [ ] Both parameters accept string values from the query string and are coerced to integers (consistent with the existing `FindSnippetsQueryDto` `@Transform(Number)`).
- [ ] Paging never changes which items match — it only selects a slice of the already-filtered, already-sorted set.

### Requirement 2: Default Values & Maximum Limits

**Description**: Defaults and hard limits keep payloads bounded and predictable for the frontend and backend.
**Priority**: Must

#### Acceptance Criteria

- [ ] Default `page = 1`.
- [ ] Default `limit = 20` (matches the implemented `FindSnippetsQueryDto` default; see Assumptions regarding `AGENTS.md` doc drift).
- [ ] `limit` maximum is `100`; any value above `100` is rejected.
- [ ] `limit` minimum is `1`; any value below `1` is rejected.
- [ ] `page` minimum is `1`; any value below `1` is rejected.
- [ ] The effective offset is `(page - 1) * limit` and the effective fetch size is `limit`.

### Requirement 3: Validation Rules & Error Messages

**Description**: Invalid paging input is rejected with the same structured error envelope used across the snippet module.
**Priority**: Must

#### Acceptance Criteria

- [ ] Validation runs through the global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`).
- [ ] Non-numeric `page` or `limit` (e.g., `page=abc`) → HTTP 400.
- [ ] `page < 1` or `limit < 1` → HTTP 400.
- [ ] `limit > 100` → HTTP 400.
- [ ] Non-integer `page` / `limit` (e.g., `page=1.5`, `limit=20.5`) → HTTP 400 (must be `@IsInt()`).
- [ ] Error body follows the module's structured format: `{ statusCode, message, errors: [{ field, message }] }`.
- [ ] The `errors` array names the offending field (`page` or `limit`) with a human-readable, actionable message (e.g., "page must not be less than 1", "limit must not be greater than 100").
- [ ] A 400 for invalid paging is returned **before** any database query executes.

### Requirement 4: Response Metadata Shape

**Description**: Every list response includes a stable `meta` object describing the paging state.
**Priority**: Must

#### Acceptance Criteria

- [ ] The response body is always `{ data: [...], meta: {...} }`.
- [ ] `meta` contains exactly:
  - `page` (number) — the current page number as requested.
  - `limit` (number) — the page size actually applied.
  - `total` (number) — total matching items across all pages.
  - `totalPages` (number) — `Math.ceil(total / limit)`; `0` only when `total = 0`.
  - `hasNextPage` (boolean) — `true` when `page < totalPages`; otherwise `false`.
  - `hasPreviousPage` (boolean) — `true` when `page > 1`; otherwise `false`.
- [ ] All `meta` fields are present on every response, including empty and out-of-range results.
- [ ] Field names and types are fixed and documented in Swagger at `/docs` (extending the existing `PaginationMetaDto`).
- [ ] Adding `hasNextPage` / `hasPreviousPage` is additive; no existing field is renamed, removed, or retyped (backward compatible).

### Requirement 5: Integration with Search, Filtering & Sorting

**Description**: Pagination composes with every other list constraint without interfering with it.
**Priority**: Must

#### Acceptance Criteria

- [ ] `total` and `totalPages` reflect the count after **all** active search terms, filters (language, tags, visibility, favorites), and sort order are applied.
- [ ] Sorting is applied before slicing, so a given `page` returns the correct ordered slice.
- [ ] `total` is a count of **distinct** snippets (not inflated by tag joins / multi-row expansions).
- [ ] Paging is the final step: `skip = (page - 1) * limit`, `take = limit`.
- [ ] Invalid paging still returns 400 even when other valid params are present; valid paging still works when combined with any mix of search/filter/sort params.

### Requirement 6: Empty Results & Out-of-Range Pages

**Description**: Edge conditions are handled gracefully and predictably, never as errors.
**Priority**: Must

#### Acceptance Criteria

- [ ] Zero matching snippets → HTTP 200, `data = []`, `total = 0`, `totalPages = 0`, `hasNextPage = false`, `hasPreviousPage = false`.
- [ ] Requested `page` greater than `totalPages` (and `totalPages > 0`) → HTTP 200, `data = []`, `meta.page` equals the requested page, `total`/`totalPages` accurate, `hasNextPage = false`, `hasPreviousPage = true`.
- [ ] Requested `page = 1` when `total = 0` → HTTP 200 with the empty-result `meta` above.
- [ ] Out-of-range paging never returns 404 and never throws an unhandled error.

### Requirement 7: Stability & Predictability for Frontend Consumption

**Description**: The contract must remain stable so frontend clients can rely on it without special-casing.
**Priority**: Must

#### Acceptance Criteria

- [ ] The response shape is identical for success, empty, and out-of-range cases (only `data` length and `meta` values differ).
- [ ] `meta` is always emitted, enabling the frontend to drive paging UI purely from the response (no client-side total estimation).
- [ ] Named paging params (`page`, `limit`) are preserved; no silent renaming to `pageSize`/`offset`.
- [ ] `totalPages` and the two boolean flags are always derivable/consistent: `hasNextPage === (page < totalPages)` and `hasPreviousPage === (page > 1)`.
- [ ] No paging parameter influences ownership scoping; results remain restricted to the authenticated owner.

---

## Success Criteria

- Every authenticated user receives a consistent, well-formed paginated response from `GET /api/v1/snippets`, regardless of result size or requested page.
- Invalid `page` / `limit` values always produce clear, structured, actionable 400 errors before any query runs.
- Empty and out-of-range page requests are handled gracefully (HTTP 200 + empty data + accurate meta), never as errors.
- Frontend clients can render paging controls (current page, total pages, next/previous enabled state) directly from the response `meta` without additional computation or special cases.
- The pagination contract is stable, documented in Swagger, and backward compatible with the existing `PaginationMetaDto`.

---

## Key Entities

### Snippet (existing)

- `id` (uuid), `title`, `description`, `sourceCode`, `language`, `visibility`, `favorite`, `ownerId`, `tags` (ManyToMany), `createdAt`, `updatedAt`.

### Paging Query Contract (existing, extended)

- `page` (int ≥ 1, default 1)
- `limit` (int 1–100, default 20)

### Pagination Metadata Contract (extended)

- `page` (number)
- `limit` (number)
- `total` (number)
- `totalPages` (number)
- `hasNextPage` (boolean) — **new**
- `hasPreviousPage` (boolean) — **new**

---

## Technical Design (Implementation-Oriented)

> These sections translate the requirements into direct development guidance, extending (not replacing) the existing `FindSnippetsQueryDto`, `FindSnippetService`, `PaginationMetaDto`, and `SnippetsResponseDto`. This is the only section with implementation detail, included at the request of the spec author.

### DTO Shape — `FindSnippetsQueryDto` (already implements paging)

The existing DTO already defines paging and is kept as-is:

```ts
@IsOptional() @Transform(({ value }) => Number(value)) @IsInt() @Min(1)
page = 1;

@IsOptional() @Transform(({ value }) => Number(value)) @IsInt() @Min(1) @Max(100)
limit = 20;
```

No change required to the DTO for pagination. Search/filter/sort fields are owned by `specs/002-snippet-search-query-engine`.

### DTO Shape — `PaginationMetaDto` (extended)

Extend the shared `src/common/dto/pagination-meta.dto.ts` to add the two boolean flags. This keeps the flag available to all paginated endpoints and preserves existing fields:

```ts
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

Derivation rules (applied in the service, see below):
- `hasNextPage = page < totalPages`
- `hasPreviousPage = page > 1`
- `totalPages = total === 0 ? 0 : Math.ceil(total / limit)`

`SnippetsResponseDto` (which already embeds `PaginationMetaDto`) automatically gains the new fields. `SnippetsResponse` interface in `src/snippet/interfaces/snippets-response.interface.ts` should be updated to include `hasNextPage` / `hasPreviousPage` for type parity.

### Controller Contract — `SnippetController.findAll`

`GET /api/v1/snippets` already binds `FindSnippetsQueryDto` via `@Query()` and delegates to `FindSnippetService.findAll(userId, query)`. No controller change is needed for pagination beyond ensuring the response is serialized through `SnippetsResponseDto` (already the case). The endpoint must continue to:
- Require authentication (`JwtAuthGuard` + `@ApiCookieAuth()`); unauthenticated → 401.
- Return 200 with `{ data, meta }`; invalid paging → 400 from the `ValidationPipe` before the handler runs.

### Service Behavior — `FindSnippetService.findAll`

Keep the existing flow (build query → filter by `ownerId` → apply search/filter/sort → paginate → return `{ data, meta }`). Only the `meta` assembly changes to compute the two boolean flags:

```ts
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

If search/filter semantics later switch the repository call to a `QueryBuilder` (per `specs/002`), the same `meta` derivation applies; `total` must remain a **distinct** snippet count to avoid tag-join inflation.

### Repository / Query Logic

- Paging is applied with `skip = (page - 1) * limit` and `take = limit`.
- `total` is the count of distinct snippets matching all active constraints (use `findAndCount` today, or a distinct count if a `QueryBuilder` with tag joins is introduced).
- Out-of-range `page` naturally yields an empty array from the repository; the service still returns full `meta`. No special branch is required for out-of-range pages — only correct `meta` derivation.

### Error Responses

Consistent with `specs/001-snippet-management` Requirement 6:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "limit", "message": "limit must not be greater than 100" }
  ]
}
```

- Non-numeric / non-integer / out-of-range `page` or `limit` → 400.
- Zero results → 200 `{ data: [], meta: { ..., total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false } }` (never 404).
- Unauthenticated → 401 before any query.

### Edge Cases

- **Empty result**: `total = 0` → `totalPages = 0`, both flags `false`.
- **Exactly one page**: `total <= limit` → `totalPages = 1`; `page = 1` → `hasNextPage = false`, `hasPreviousPage = false`.
- **Last page**: `page === totalPages > 1` → `hasNextPage = false`, `hasPreviousPage = true`.
- **First page, many pages**: `page = 1 < totalPages` → `hasNextPage = true`, `hasPreviousPage = false`.
- **Out-of-range page**: `page > totalPages > 0` → empty `data`, `meta.page` echoes requested page, `hasNextPage = false`, `hasPreviousPage = true`.
- **`limit` at max (100)**: valid; `totalPages = ceil(total/100)`.
- **Whitespace / non-numeric strings**: failed coercion → `Number(value)` yields `NaN` → `@IsInt()` fails → 400.
- **Cross-user isolation**: `ownerId` always injected from JWT; paging never exposes another user's data.

### Test Cases

**Unit — `FindSnippetsQueryDto` (paging only)**
- No params → `page = 1`, `limit = 20`.
- `page=3&limit=10` → parsed correctly.
- `limit=0` → fails validation.
- `limit=101` → fails validation.
- `page=0` → fails validation.
- `page=abc` / `limit=abc` → fails validation (non-numeric).
- `page=1.5` / `limit=20.5` → fails validation (not integer).

**Unit — `PaginationMetaDto` / service `meta` derivation**
- `total=0` → `totalPages=0`, `hasNextPage=false`, `hasPreviousPage=false`.
- `total=45, limit=20, page=1` → `totalPages=3`, `hasNextPage=true`, `hasPreviousPage=false`.
- `total=45, limit=20, page=3` → `totalPages=3`, `hasNextPage=false`, `hasPreviousPage=true`.
- `total=20, limit=20, page=1` → `totalPages=1`, both flags `false`.
- `total=45, limit=20, page=99` → `totalPages=3`, `hasNextPage=false`, `hasPreviousPage=true`, `data=[]`.

**Unit — `FindSnippetService` (repository mocked)**
- `skip` computed as `(page - 1) * limit`, `take = limit`.
- Ownership `where` always includes `ownerId`.
- Returns `{ data, meta }` with all six `meta` fields populated.
- `meta` consistency: `hasNextPage === (page < totalPages)` and `hasPreviousPage === (page > 1)`.

**Integration — `GET /api/v1/snippets` (test DB or mocked repo)**
- Default request → 200 with `page=1`, `limit=20`, full `meta`.
- `?page=2&limit=5` → second slice, accurate `totalPages` and flags.
- `?limit=101` → 400 with field error on `limit`.
- `?page=0` → 400 with field error on `page`.
- `?page=abc` → 400.
- Empty dataset → 200, `data=[]`, `total=0`, `totalPages=0`, both flags `false`.
- `?page=999` with 3 pages of data → 200, `data=[]`, `hasNextPage=false`, `hasPreviousPage=true`.
- Combined with search/filter/sort (owned by `002`): `total`/`totalPages` reflect the filtered set; paging still correct.
- Unauthenticated → 401 before any query.

---

## Assumptions

- Users are already authenticated; `ownerId` comes from the JWT via `@CurrentUser('id')`.
- The existing `FindSnippetsQueryDto` / `FindSnippetService` / `PaginationMetaDto` / `SnippetsResponseDto` are extended in place (not replaced).
- Default `limit = 20` follows the **implemented** `FindSnippetsQueryDto` to preserve live compatibility. `AGENTS.md` documents `limit = 10`; this is doc drift and should be reconciled (recommend updating `AGENTS.md` to match the implementation, or vice versa) — flagged here so the discrepancy is resolved deliberately, not silently.
- `hasNextPage` / `hasPreviousPage` booleans are the chosen next/prev representation (no nullable page numbers or generated URLs), prioritizing frontend stability.
- `total` is a distinct snippet count; if the repository moves to a `QueryBuilder` with tag joins (per `002`), the count must remain distinct to avoid inflation.
- Paging params are named `page` / `limit` (not `pageSize` / `offset`) to stay consistent with the shipped endpoint and `AGENTS.md`.

---

## Dependencies

- Authentication system (JWT, `JwtAuthGuard`, `@CurrentUser`) — ownership scoping.
- Existing `Snippet` / `Tag` entities and `snippet_tags` join table.
- Global `ValidationPipe` configuration (already present per `AGENTS.md`).
- Existing `PaginationMetaDto` and `SnippetsResponseDto` (shared, in `src/common` and `src/snippet/dto`).
- PostgreSQL database.
- Search/filter/sort contract owned by `specs/002-snippet-search-query-engine` (pagination composes with it).

---

## Out of Scope

- Redesigning the list endpoint or its URL/route.
- Changing search, filtering, or sorting semantics (owned by `002`).
- Cursor-based / keyset pagination (this spec covers offset-based paging only).
- Renaming `page` / `limit` to `pageSize` / `offset`.
- Server-generated pagination links / HATEOAS URLs.
- Pagination for other endpoints (create/update/delete, single-item fetch).
- Public snippet discovery / cross-user listing.
