# Tasks: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
**Created**: 2026-07-19
**Total Tasks**: 15

---

## Phase 1: Setup

Verify the existing snippet module and required infrastructure before extending.

- [ ] T001 Verify existing snippet module files exist (`src/snippet/dto/find-snippets-query.dto.ts`, `src/snippet/services/find-snippet.service.ts`, `src/snippet/snippet.controller.ts`) and confirm the global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) is configured in `src/main.ts`

---

## Phase 2: Foundational

Extend the query DTO — required by all user stories.

- [ ] T002 Extend `FindSnippetsQueryDto` in `src/snippet/dto/find-snippets-query.dto.ts`: add `search` (optional trimmed string), `language` (string[] via `parseMulti`), `tags` (string[] via `parseMulti`), `visibility` (`@IsIn(['all','public','private'])`, default `all`), and `favoritesOnly` (boolean via transform); keep existing `page`, `limit`, `sortBy`, `sortOrder`

---

## Phase 3: US1 - Full-Text Search

**Goal**: Authenticated users can search their snippets by a free-text term across title, description, language, and tag names (case-insensitive, partial, tokenized AND).

**Independent Test Criteria**:
- `?search=react` returns snippets whose title/description/language/tag name matches (case-insensitive, partial)
- `?search=react hooks` returns only snippets matching both tokens
- Empty/whitespace search is ignored (no restriction)
- Results are scoped to the authenticated owner only

- [ ] T003 [US1] Implement search condition in `FindSnippetService.findAll` (`src/snippet/services/find-snippet.service.ts`): `leftJoin('snippet.tags','tag')`, always `andWhere('snippet.ownerId = :ownerId')`, split `search` on whitespace and add one `andWhere` per token combining the four fields with `ILIKE :p` (parameterized)

---

## Phase 4: US2 - Faceted Filtering

**Goal**: Users can filter by language, tags, visibility, and favorites; OR within a facet, AND across facets.

**Independent Test Criteria**:
- `?language=typescript&language=python` returns snippets in either language (exact, case-insensitive `IN`)
- `?tags=react,hooks` returns snippets with at least one of the tags (OR within facet)
- `?visibility=public` / `private` restricts accordingly; `all` applies no restriction
- `?favoritesOnly=true` returns only `favorite = true`
- All filters combine via AND with search and each other

- [ ] T004 [US2] Add language filter in `FindSnippetService.findAll`: `LOWER(snippet.language) IN (:...langs)` with lowercased inputs (OR within facet)
- [ ] T005 [US2] Add tags filter in `FindSnippetService.findAll`: `tag.name ILIKE ANY(:tagNames)` (OR within facet, ≥1 match)
- [ ] T006 [US2] Add visibility filter in `FindSnippetService.findAll`: `snippet.visibility = :v` only when `visibility !== 'all'`
- [ ] T007 [US2] Add favorites filter in `FindSnippetService.findAll`: `snippet.favorite = TRUE` when `favoritesOnly` is true

---

## Phase 5: US3 - Sorting & Pagination

**Goal**: Results sort by the four PRD presets and paginate with accurate metadata.

**Independent Test Criteria**:
- `?sortBy=title&sortOrder=ASC` returns title A–Z; other presets map per contract
- Default is `createdAt DESC`
- `meta.total` equals distinct snippet count (not inflated by tag join)
- `meta.totalPages` is correct; page beyond range returns empty `data` with correct `meta`

- [ ] T008 [US3] Apply sorting and pagination in `FindSnippetService.findAll`: `orderBy(snippet.${sortBy}, sortOrder)` (allowlisted enum), `skip((page-1)*limit).take(limit)`, compute `total` via distinct count, return `{ data, meta: { page, limit, total, totalPages } }`

---

## Phase 6: US4 - Validation, Errors & Ownership

**Goal**: All query parameters validate; invalid input yields 400 with structured errors; ownership is enforced; no cross-user leakage.

**Independent Test Criteria**:
- Invalid `sortBy`/`sortOrder`/`visibility` → 400 with `{ field, message }`
- Out-of-range `page`/`limit` or non-boolean `favoritesOnly` → 400
- Unauthenticated request → 401 before any query
- `ownerId` is taken from JWT, never from query

- [ ] T009 [US4] Verify ownership and validation wiring in `FindSnippetService.findAll` and `SnippetController.findAll` (`src/snippet/snippet.controller.ts`): confirm `ownerId` injected via `@CurrentUser('id')`, `@Query()` bound to `FindSnippetsQueryDto`, and global `ValidationPipe` produces the structured 400 error contract (no new guard needed)

---

## Phase 7: US5 - Performance & Documentation

**Goal**: Queries are PostgreSQL-friendly and documented in Swagger; performance target p95 < 500ms.

**Independent Test Criteria**:
- Query uses parameterized `QueryBuilder` only (no string-concatenated SQL)
- `GET /api/v1/snippets` in Swagger (`/docs`) shows all new query params
- Notes capture optional trigram/GIN index for future scale-up

- [ ] T010 [P] Add Swagger `@ApiQuery` / update `findAll` operation docs in `src/snippet/snippet.controller.ts` for `search`, `language`, `tags`, `visibility`, `favoritesOnly`
- [ ] T011 [P] Confirm `FindSnippetService.findAll` uses parameterized conditions and distinct count; add a code comment noting the optional trigram/GIN index opportunity (no schema change) in `src/snippet/services/find-snippet.service.ts`

---

## Phase 8: Tests & Verification

**Goal**: Cover query logic, validation errors, and integration behavior; confirm lint/typecheck/tests pass.

- [ ] T012 [P] Write/extend unit tests in `src/snippet/services/find-snippet.service.spec.ts`: mock repository, assert correct `andWhere` per search token and each facet, sort mapping, and distinct `total` count
- [ ] T013 [P] Write/extend controller tests in `src/snippet/snippet.controller.spec.ts`: assert 400 on invalid enum/bounds, 401 when unauthenticated, 200 with empty `data` on no match
- [ ] T014 [P] Add integration test (test DB or mocked repo) in `src/snippet/snippet.controller.spec.ts` (or dedicated spec): combined search+filters+sort+pagination returns owner-scoped, ordered, paginated results; cross-user isolation; empty-result returns 200
- [ ] T015 [P] Run `pnpm lint`, `pnpm typecheck` (`npx tsc --noEmit`), and `pnpm test`; ensure all pass

---

## Dependencies

```
T001 ──▶ T002 ──▶ T003 ──▶ T004 ──▶ T005 ──▶ T006 ──▶ T007 ──▶ T008 ──▶ T009
                                                                          │
                                                      T010 ─┐            │
                                                      T011 ─┤            ▼
                                                      T012 ─┼──▶ T015 (verification)
                                                      T013 ─┤
                                                      T014 ─┘
```

- DTO (T002) blocks all service tasks (T003–T009).
- Service tasks (T003–T008) are sequential edits to the same file.
- Swagger (T010), perf/docs (T011), and all test tasks (T012–T014) are independent files and can run in parallel after T009.
- Verification (T015) runs after all implementation and test tasks.

## Parallel Execution Examples

- After T009 completes, run in parallel: `T010`, `T011`, `T012`, `T013`, `T014` (different files, no interdependencies).
- Within a story phase, tasks are sequential (same service file); do not parallelize T003–T008.

## Implementation Strategy

- **MVP scope**: US1 (search) + US2 (filters) + US3 (sort/pagination) + US4 (validation/ownership) — i.e., T001–T009. This delivers the complete, usable query engine.
- **Incremental delivery**: Land the DTO (T002) first, then build the `QueryBuilder` in T003–T008, verify with T009, then add docs/tests (T010–T014) and gate on T015.
- US5 (T010–T011) is documentation/performance hardening and can follow the MVP without blocking it.

## Format Validation

- All tasks use `- [ ] Txxx [P?] [Story?] Description with file path`.
- Setup (T001) and Foundational (T002) carry no story label.
- User-story phases (T003–T009) carry [US1]–[US4] labels.
- Polish/test phases (T010–T015) carry no story label; parallelizable ones marked [P].
