# Snippet Search & Query Engine Specification

**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Feature Directory**: specs/002-snippet-search-query-engine

---

## Overview

This feature extends `GET /api/v1/snippets` with a Search & Query Engine so authenticated users can find their own snippets quickly through full-text search, faceted filters (language, tags, visibility, favorites), sorting, and pagination. It builds directly on the existing `FindSnippetsQueryDto` / `FindSnippetService` foundation and the Authenticated Snippet CRUD feature (spec `001-snippet-management`).

The goal is a single, combinable query surface that matches the PRD's "search as you type" promise (PRD §15.3, §15.4): results return without a full page reload, filters combine with an active search term, and sorting works across all of them.

Scope is strictly backend. No new infrastructure (no separate search service, no external index). The design relies on PostgreSQL-friendly `ILIKE` partial matching and `QueryBuilder` composition against the existing `snippets` / `snippet_tags` / `tags` tables.

---

## Clarifications

### Session 2026-07-19

- Q: How should multiple selected tags be combined (within the tag facet)? → A: OR — a snippet matches if it carries **at least one** of the selected tags (confirmed; already reflected in Requirement 3 and Technical Design).
- Q: How should the language filter match stored values? → A: Exact, case-insensitive match via `IN` (not partial `ILIKE`); Technical Design query logic updated to `LOWER(snippet.language) IN (...)`.
- Q: What is the canonical multi-value query parameter format? → A: Comma-separated string (`tags=react,hooks`) as canonical, also accepting repeated params (already reflected in `parseMulti` DTO transform).

---

## User Scenarios & Testing

### Primary User Scenario

1. Authenticated user opens their Snippets List
2. User types a term into the search box (debounced client-side, ~300ms per PRD §15.3)
3. Backend returns matching snippets across title, description, language, and tag names
4. User applies filters (language, tags, visibility, favorites-only) — each combines with the active search
5. User changes sort order (newest, oldest, recently updated, title A–Z)
6. User pages through results

### Alternate Scenarios

- **Empty search text**: User clears the search box; all snippets matching other filters are returned (search is ignored, not treated as an error).
- **Multiple tags selected**: User selects `react` and `hooks`; results include snippets tagged with at least one of them (OR within the tag facet), narrowed further by other facets (AND across facets).
- **No matches**: Search/filter combination yields zero snippets; backend returns HTTP 200 with an empty `data` array and `total: 0` (never 404).
- **Conflicting filters**: User filters by `visibility=public` and `favoritesOnly=true` but has no public favorites; backend returns an empty result set, not an error.
- **Unauthenticated request**: Request without a valid JWT returns HTTP 401 before any query runs.
- **Invalid filter value**: User supplies `sortOrder=sideways` or `visibility=secret`; backend returns HTTP 400 with a structured field-level error.

### Testing Scenarios

- Search term matches title, description, language, and tag names (case-insensitive, partial)
- Multiple search tokens are combined with AND semantics
- Empty / whitespace-only search string is ignored
- Single and multiple language filters work (OR within facet)
- Single and multiple tag filters work (OR within facet) and combine with other facets via AND
- Visibility filter (`all` / `public` / `private`) works; `all` applies no restriction
- `favoritesOnly=true` restricts to favorited snippets
- All four sort presets map to correct `sortBy` / `sortOrder`
- Pagination meta (`page`, `limit`, `total`, `totalPages`) is accurate even when tag join inflates row counts
- Invalid enum values (sort, visibility) return 400 with field errors
- Zero-result queries return 200 with empty array, not 404
- Results are scoped to the authenticated owner only (no cross-user leakage)

---

## Functional Requirements

### Requirement 1: Full-Text Search

**Description**: Authenticated users can search their snippets by a free-text term matched case-insensitively and partially across `title`, `description`, `language`, and associated `tag.name`.
**Priority**: Must

#### Acceptance Criteria

- [ ] Search matches across `title`, `description`, `language`, and `tag.name`
- [ ] Matching is case-insensitive
- [ ] Matching is partial (substring), per PRD §15.3 "partial matching"
- [ ] The `search` query parameter is optional; when omitted or empty/whitespace, it imposes no restriction
- [ ] The search term is split on whitespace into tokens; a snippet must match **every** token (AND) against **any** of the four fields
- [ ] Search is restricted to snippets owned by the authenticated user
- [ ] Search combines with all other filters and sorting

### Requirement 2: Language Filtering

**Description**: Users can filter by one or more programming languages.
**Priority**: Must

#### Acceptance Criteria

- [ ] `language` accepts one or more values (comma-separated string or repeated query param)
- [ ] A snippet matches if its `language` is **any** of the provided values (OR within facet)
- [ ] Filtering is case-insensitive on the language value
- [ ] When `language` is omitted, no language restriction is applied
- [ ] Filter combines with all other filters (AND across facets)

### Requirement 3: Tag Filtering

**Description**: Users can filter by one or more tag names.
**Priority**: Must

#### Acceptance Criteria

- [ ] `tags` accepts one or more values (comma-separated string or repeated query param)
- [ ] A snippet matches if it carries **at least one** of the provided tags (OR within facet)
- [ ] Tag matching is case-insensitive on the tag name
- [ ] When `tags` is omitted, no tag restriction is applied
- [ ] Tag filter combines with all other filters (AND across facets) and with search

### Requirement 4: Visibility Filtering

**Description**: Users can restrict results by visibility.
**Priority**: Must

#### Acceptance Criteria

- [ ] `visibility` accepts `all` (default), `public`, or `private`
- [ ] `all` applies no visibility restriction
- [ ] `public` returns only `visibility = public` snippets
- [ ] `private` returns only `visibility = private` snippets
- [ ] An unsupported visibility value returns HTTP 400 with a field error

### Requirement 5: Favorites-Only Filtering

**Description**: Users can restrict results to favorited snippets.
**Priority**: Must

#### Acceptance Criteria

- [ ] `favoritesOnly` accepts `true` / `false` (default `false`)
- [ ] `true` returns only snippets where `favorite = true`
- [ ] `false` applies no favorite restriction
- [ ] Filter combines with all other filters via AND

### Requirement 6: Sorting

**Description**: Users can sort results by four presets that map to backend `sortBy` / `sortOrder`.
**Priority**: Must

#### Acceptance Criteria

- [ ] Supported presets map as:
  | Preset (UI) | sortBy | sortOrder |
  |-------------|--------|-----------|
  | Newest first (default) | `createdAt` | `DESC` |
  | Oldest first | `createdAt` | `ASC` |
  | Recently updated | `updatedAt` | `DESC` |
  | Title A–Z | `title` | `ASC` |
- [ ] Default sort is `createdAt DESC` when no sort params provided
- [ ] Unsupported `sortBy` / `sortOrder` values return HTTP 400 with a field error

### Requirement 7: Pagination

**Description**: Results are paginated and return consistent metadata.
**Priority**: Must

#### Acceptance Criteria

- [ ] `page` (int ≥ 1, default 1) and `limit` (int 1–100, default 20) control paging
- [ ] Response includes `meta` with `page`, `limit`, `total`, and `totalPages`
- [ ] `total` reflects the count of **distinct** snippets matching the query (not inflated by the tag join)
- [ ] Out-of-range `page` beyond `totalPages` returns an empty `data` array with correct `meta`, not an error
- [ ] Naming preserved from existing `FindSnippetsQueryDto`: `page` and `limit` (PRD uses `pageSize`; see Assumptions)

### Requirement 8: Request Validation

**Description**: All query parameters are validated and rejected with consistent structured errors.
**Priority**: Must

#### Acceptance Criteria

- [ ] Validation uses the global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`)
- [ ] Invalid enum values for `sortBy`, `sortOrder`, `visibility` return HTTP 400
- [ ] Non-numeric or out-of-range `page` / `limit` return HTTP 400
- [ ] Non-boolean `favoritesOnly` returns HTTP 400
- [ ] Error body follows the structured format from `001-snippet-management`: `{ statusCode, message, errors: [{ field, message }] }`

### Requirement 9: Ownership Enforcement & Consistent Errors

**Description**: Query results are scoped to the authenticated owner; errors are consistent and never leak existence of other users' data.
**Priority**: Must

#### Acceptance Criteria

- [ ] `ownerId` is taken from the authenticated JWT, never from query input
- [ ] Results never include snippets owned by another user
- [ ] A zero-result query returns HTTP 200 with empty `data`, never 404
- [ ] Unauthenticated requests return HTTP 401 before query execution

### Requirement 10: Performance

**Description**: Search and filter responses meet the PRD performance target.
**Priority**: Should

#### Acceptance Criteria

- [ ] Search/filter responses target p95 under 500ms (PRD §16.1)
- [ ] Queries use parameterized `QueryBuilder` conditions (no string-concatenated SQL)
- [ ] Indexes on `ownerId`, and optionally a GIN/trigram index on `title`/`description`, are leveraged where available
- [ ] No N+1 queries; tags are loaded via a single join

---

## Success Criteria

- Authenticated users can locate any of their snippets via combined search + filters within the PRD performance target (p95 < 500ms)
- Every filter and sort combination returns correct, consistent results scoped to the owner
- Invalid query parameters always produce clear, structured, actionable 400 errors
- Zero-result queries are handled gracefully (200 + empty list), never as errors
- The API contract is stable and documented in Swagger at `/docs`

---

## Key Entities

### Snippet (existing)

- `id` (uuid), `title`, `description`, `sourceCode`, `language` (nullable string), `visibility` (`public`|`private`), `favorite` (boolean), `ownerId` (uuid), `tags` (ManyToMany), `createdAt`, `updatedAt`

### Tag (existing)

- `id` (uuid), `name`, `snippets` (ManyToMany via `snippet_tags` join table)

### Query Contract (new)

- `search`, `language[]`, `tags[]`, `visibility`, `favoritesOnly`, plus existing `page`, `limit`, `sortBy`, `sortOrder`

---

## Technical Design (Implementation-Oriented)

> These sections translate the requirements into direct development guidance, extending (not replacing) the existing `FindSnippetsQueryDto` and `FindSnippetService`.

### DTO Shape — `FindSnippetsQueryDto` (extended)

Preserve existing fields (`page`, `limit`, `sortBy`, `sortOrder`) and add:

```ts
// existing
@IsOptional() @Transform(({value}) => Number(value)) @IsInt() @Min(1) page = 1;
@IsOptional() @Transform(({value}) => Number(value)) @IsInt() @Min(1) @Max(100) limit = 20;
@IsOptional() @IsIn(['createdAt','updatedAt','title']) sortBy = 'createdAt';
@IsOptional() @IsIn(['ASC','DESC']) sortOrder: 'ASC' | 'DESC' = 'DESC';

// new
@ApiPropertyOptional({ description: 'Free-text search across title, description, language, and tag names', required: false })
@IsOptional() @IsString() @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
search?: string;

@ApiPropertyOptional({ description: 'One or more languages (comma-separated or repeated)', required: false, type: [String] })
@IsOptional() @Transform(parseMulti) @IsArray() @IsString({ each: true })
language?: string[];

@ApiPropertyOptional({ description: 'One or more tag names (comma-separated or repeated)', required: false, type: [String] })
@IsOptional() @Transform(parseMulti) @IsArray() @IsString({ each: true })
tags?: string[];

@ApiPropertyOptional({ description: 'Visibility filter', enum: ['all','public','private'], default: 'all' })
@IsOptional() @IsIn(['all','public','private']) visibility = 'all';

@ApiPropertyOptional({ description: 'Return only favorited snippets', type: Boolean, default: false })
@IsOptional() @Transform(({value}) => value === 'true' || value === true) @IsBoolean()
favoritesOnly = false;
```

`parseMulti` normalizes a value into a string array: `undefined` → `undefined`; string with commas → split & trim & drop empties; already-array → flatten/trim; single string → `[value]`. Empty result after normalization → `undefined` (so the filter is skipped).

### Controller Contract — `SnippetController.findAll`

`GET /api/v1/snippets` (auth required via `JwtAuthGuard` + `@ApiCookieAuth()`), bound to `FindSnippetsQueryDto` via `@Query()`.

- Delegates to `FindSnippetService.findAll(ownerId, query)`.
- Documents query params with `@ApiQuery` / DTO `@ApiPropertyOptional` so Swagger reflects them.
- No new guard needed; ownership is enforced by injecting `ownerId` from `@CurrentUser('id')`.
- 200 → `SnippetsResponseDto`; 400 → validation error; 401 → unauthenticated.

### Service Behavior — `FindSnippetService.findAll`

1. Receive `ownerId` (string) and the validated `FindSnippetsQueryDto`.
2. Build a `QueryBuilder` for `Snippet` aliased `snippet` with `leftJoin` to `snippet.tags` (alias `tag`) so tag-name search/filter can be applied.
3. Always `andWhere('snippet.ownerId = :ownerId', { ownerId })` — ownership enforcement.
4. Apply optional conditions (see Repository/Query Logic), each guarded by `if (...)`.
5. Apply `orderBy` from `sortBy`/`sortOrder`.
6. Apply `skip`/`take` for pagination.
7. Execute a **distinct** count + paged fetch, then shape the `{ data, meta }` response using the existing `SnippetsResponse` interface.

### Repository / Query Logic

Use `QueryBuilder` composition (AGENTS.md guidance: `if (...) { query.andWhere(...) }`):

```ts
const qb = this.snippetRepository.createQueryBuilder('snippet')
  .leftJoin('snippet.tags', 'tag');

qb.andWhere('snippet.ownerId = :ownerId', { ownerId });

// search: every token must match ANY of the four fields (ILIKE, case-insensitive partial)
if (search) {
  const tokens = search.split(/\s+/).filter(Boolean);
  tokens.forEach((token, i) => {
    const p = `search${i}`;
    qb.andWhere(
      `(snippet.title ILIKE :${p} OR snippet.description ILIKE :${p}
        OR snippet.language ILIKE :${p} OR tag.name ILIKE :${p})`,
      { [p]: `%${token}%` },
    );
  });
}

// language facet (OR within) — exact, case-insensitive match (IN)
if (language?.length) {
  const langs = language.map((l) => l.toLowerCase());
  qb.andWhere('LOWER(snippet.language) IN (:...languages)', { languages: langs });
}

// tags facet (OR within): snippet must have at least one selected tag
if (tags?.length) {
  qb.andWhere('tag.name ILIKE ANY(:tagNames)', { tagNames: tags });
}

// visibility facet
if (visibility !== 'all') {
  qb.andWhere('snippet.visibility = :visibility', { visibility });
}

// favorites facet
if (favoritesOnly) {
  qb.andWhere('snippet.favorite = TRUE');
}

// sorting
qb.orderBy(`snippet.${sortBy}`, sortOrder);

// pagination
qb.skip((page - 1) * limit).take(limit);

// distinct count to avoid tag-join inflation
const total = await qb.getCount();            // use distinct id count in impl
const data = await qb.distinct(true).getMany();

return {
  data,
  meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
};
```

Notes:
- Use `ILIKE` for case-insensitive partial matching (PostgreSQL). Parameterized via `:param` to prevent SQL injection.
- The tag join is required for both tag search and tag filtering; it can inflate row counts, so the count query must count **distinct** snippet ids (`qb.distinct(true)` or a subquery on `snippet.id`). Paged `getMany()` with `distinct(true)` keeps rows unique.
- `language` filter uses exact, case-insensitive `IN` (`LOWER(snippet.language) IN (...)`); OR semantics within the facet.
- All conditions are additive (`AND`) across facets; `OR` only applies within a single facet.

### Error Responses

Consistent with `001-snippet-management` Requirement 6:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "sortOrder", "message": "sortOrder must be one of the following values: ASC, DESC" }
  ]
}
```

- Invalid enum (`sortBy`, `sortOrder`, `visibility`) → 400
- Non-numeric / out-of-range `page`, `limit` → 400
- Non-boolean `favoritesOnly` → 400
- Zero results → 200 `{ data: [], meta: {...total:0} }` (never 404)
- Unauthenticated → 401 before any query

### Edge Cases

- **Empty search text**: `search` trimmed to empty/`undefined` → search condition skipped entirely; returns all snippets matching other filters.
- **Multiple tags**: OR within tag facet; combined with other facets via AND. Selecting `react,hooks` returns snippets tagged with either, narrowed by language/visibility/search.
- **Conflicting filters** (e.g., `visibility=public` + `favoritesOnly=true` with no public favorites): valid combination that happens to match nothing → empty `data`, HTTP 200, not an error.
- **No results**: always HTTP 200 with empty array + accurate `meta` (`total: 0`, `totalPages: 0`). No 404.
- **Language not in supported list**: filter is free-text against stored `language`; if no snippet matches, returns empty — no validation against the supported-language dictionary (filtering, not creation).
- **Page beyond totalPages**: returns empty `data` with correct `meta`.
- **Whitespace-only / comma-only multi-values**: normalized to `undefined`/`[]`, so the corresponding filter is skipped.
- **Cross-user isolation**: `ownerId` is always injected from the JWT; a query can never return another user's snippets even if they guess ids.

### Test Cases

**Unit — `FindSnippetsQueryDto`**
- Valid default query parses with `page=1`, `limit=20`, `sortBy=createdAt`, `sortOrder=DESC`, `visibility=all`, `favoritesOnly=false`.
- `limit=200` → fails validation (max 100).
- `visibility=secret` → fails validation.
- `favoritesOnly=notabool` → fails validation.
- Comma-separated `tags=react,hooks` → parsed to `['react','hooks']`.
- `search='  '` → normalized to `undefined`/`''` (skipped).

**Unit — `FindSnippetService` (repository mocked)**
- Ownership `where` always includes `ownerId`.
- Search token builds one `andWhere` per token across the four fields with `ILIKE` + `%`.
- `language` / `tags` arrays produce facet `andWhere` (OR within facet).
- `visibility !== 'all'` adds equality condition.
- `favoritesOnly=true` adds `favorite = TRUE`.
- Returns `{ data, meta }` with correct `totalPages` and distinct count.

**Integration — `GET /api/v1/snippets` (test DB or mocked repo)**
- Authenticated user sees only own snippets (seed second user's snippets; assert absence).
- `?search=react` returns snippets whose title/description/language/tag match case-insensitively and partially.
- `?search=react hooks` (two tokens) returns only snippets matching both tokens.
- `?language=typescript&language=python` returns snippets in either language.
- `?tags=react&tags=hooks` returns snippets with at least one of the tags.
- `?visibility=public` returns only public; `?visibility=private` only private; default includes both.
- `?favoritesOnly=true` returns only favorited.
- Combined `?search=foo&language=typescript&tags=react&visibility=public&favoritesOnly=true` returns the intersection.
- `?sortBy=title&sortOrder=ASC` returns title A–Z; verify ordering.
- Pagination: `?page=2&limit=5` returns the second page and accurate `meta.totalPages`.
- `?sortOrder=BAD` → 401? No → 400 with structured errors.
- Empty result combination → 200 with `data: []`, `total: 0`.
- Unauthenticated request → 401.

---

## Assumptions

- Users are already authenticated; `ownerId` comes from the JWT via `@CurrentUser('id')`.
- The existing `FindSnippetsQueryDto` / `FindSnippetService` / `SnippetsResponse` interface are extended in place (not replaced).
- PRD §18 / API table uses `pageSize` and a single `sort` param; this backend preserves the already-implemented `limit` / `sortBy`+`sortOrder` naming for consistency with `001-snippet-management` and existing code. The four PRD sort presets map to `sortBy`/`sortOrder` as defined in Requirement 6.
- Within-facet OR, across-facet AND is the chosen faceted-search semantics (standard for multi-select filters).
- Search uses `ILIKE` partial matching (matches PRD "partial matching"); an optional GIN/trigram index may be added later for scale but is not required for MVP.
- Language filter is free-text against stored values; it is not validated against the supported-language dictionary (that validation belongs to snippet creation).
- A GIN index on `snippet_tags` / trigram index on `title`+`description` is recommended but optional; query correctness does not depend on it.

---

## Dependencies

- Authentication system (JWT, `JwtAuthGuard`, `@CurrentUser`)
- Existing Snippet / Tag entities and `snippet_tags` join table
- Global `ValidationPipe` configuration (already present per AGENTS.md)
- PostgreSQL database

---

## Out of Scope

- Public snippet search / discovery (public sharing is a separate feature)
- Tag autocomplete / tag dictionary endpoint (`GET /tags`)
- Dashboard analytics (most-used languages/tags, recent activity)
- Snippet versioning / history
- A dedicated search microservice or external search engine (e.g., Elasticsearch)
- Sorting by relevance / score ranking
- Saving / naming search presets
