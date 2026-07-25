# Tasks: Snippet Pagination

**Feature**: 003-snippet-pagination
**Plan**: specs/003-snippet-pagination/plan/IMPL_PLAN.md
**Status**: Draft
**Created**: 2026-07-19

---

## Context

This feature extends the `GET /api/v1/snippets` list endpoint with a stable, frontend-friendly pagination `meta` block (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`). It composes transparently with the search/filter/sort feature (`002`). The change is additive and backward compatible: no new entities, no new query parameters, no new infrastructure. Tests are included because the spec explicitly requests test expectations.

---

## Phase 1: Setup

- [ ] T001 Confirm the existing `snippet/` module, `PaginationMetaDto` (`src/common/dto/pagination-meta.dto.ts`), `FindSnippetService`, and `FindSnippetsQueryDto` are present and build cleanly (`pnpm lint && pnpm typecheck`)
- [ ] T002 [P] Verify no schema migration is required (no new columns/tables) per plan/quickstart.md — confirm `dist` builds and `snippets`/`snippet_tags` schema is unchanged

---

## Phase 2: Foundational (blocking prerequisites)

- [ ] T003 Extend shared `PaginationMetaDto` in `src/common/dto/pagination-meta.dto.ts` with `hasNextPage: boolean` and `hasPreviousPage: boolean`, each annotated with `@ApiProperty` (description + example) — this is the single source of truth consumed by `SnippetsResponseDto`
- [ ] T004 Update `SnippetsResponse` interface in `src/snippet/interfaces/snippets-response.interface.ts` to add `hasNextPage` and `hasPreviousPage` to the `meta` object for type parity with `PaginationMetaDto`

**Independent test criteria (Phase 2)**: `PaginationMetaDto` compiles; `SnippetsResponseDto` (which embeds it) gains the two fields; `pnpm typecheck` passes with no type errors.

---

## Phase 3: [US1] Response Metadata Shape (Spec Requirement 4)

**Goal**: Every list response returns a stable `meta` with all six fields, including the new boolean flags.

- [ ] T005 [US1] Update `meta` assembly in `FindSnippetService.findAll` (`src/snippet/services/find-snippet.service.ts`) to compute `totalPages = total === 0 ? 0 : Math.ceil(total / limit)`, `hasNextPage = page < totalPages`, `hasPreviousPage = page > 1`, and return them alongside `page`, `limit`, `total`
- [ ] T006 [US1] Ensure `meta` is emitted on every response path (success, empty result, out-of-range page) — no early return bypasses `meta`
- [ ] T007 [P] [US1] Add/extend `find-snippet.service.spec.ts` to assert `meta` contains all six fields and that `hasNextPage === (page < totalPages)` and `hasPreviousPage === (page > 1)` for cases: `total=0`, `total=20/limit=20`, `total=45/limit=20/page=1`, `total=45/limit=20/page=3`, `total=45/limit=20/page=99`

**Independent test criteria (US1)**: A unit test with a mocked repository returns `{ data, meta }` where `meta` always has `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage` and the two booleans are consistent with `page`/`totalPages`.

---

## Phase 4: [US2] Paging Query Parameters & Defaults (Spec Requirements 1 & 2)

**Goal**: `page` (≥1, default 1) and `limit` (1–100, default 20) behave as specified and remain compatible with the live endpoint.

- [ ] T008 [US2] Confirm `FindSnippetsQueryDto` (`src/snippet/dto/find-snippets-query.dto.ts`) keeps `page` (`@Transform(Number) @IsInt() @Min(1)`, default 1) and `limit` (`@Transform(Number) @IsInt() @Min(1) @Max(100)`, default 20) unchanged — no edit required, only verification
- [ ] T009 [P] [US2] Add/extend `find-snippet.service.spec.ts` for paging math: `skip = (page - 1) * limit` and `take = limit` are passed to the repository for `page=1/limit=20`, `page=2/limit=5`, and `page=3/limit=10`

**Independent test criteria (US2)**: DTO parses default and custom `page`/`limit`; service computes correct `skip`/`take` offsets. (Existing DTO already implements this; tasks verify, not change.)

---

## Phase 5: [US3] Validation Rules & Error Messages (Spec Requirement 3)

**Goal**: Invalid paging input returns the project-standard 400 before any query.

- [ ] T010 [US3] Verify global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) rejects `page`/`limit` violations via `@IsInt()`/`@Min`/`@Max` — document the expected 400 body `{ statusCode, message, errors: [{ field, message }] }` in the service/controller spec
- [ ] T011 [P] [US3] Add/extend `snippet.controller.spec.ts` (or DTO spec) asserting 400 for: `page=0`, `page=abc`, `page=1.5`, `limit=0`, `limit=101`, `limit=20.5`; each error names the offending field (`page` or `limit`)

**Independent test criteria (US3)**: Sending any out-of-bounds/non-integer `page` or `limit` yields HTTP 400 with a structured `errors` array naming the field; the controller/handler is never reached (no DB query).

---

## Phase 6: [US4] Integration with Search, Filtering & Sorting (Spec Requirement 5)

**Goal**: Pagination composes with the `002` search/filter/sort contract; `total`/`totalPages` reflect the filtered set and remain a distinct snippet count.

- [ ] T012 [US4] Document (in `find-snippet.service.ts` comments) that when `002`'s `QueryBuilder` path is active with `leftJoin('snippet.tags')`, `total` MUST be a distinct snippet-id count to avoid tag-join inflation; keep `skip`/`take` as the final step after all `andWhere`/sort
- [ ] T013 [P] [US4] Add/extend `find-snippet.service.spec.ts` (or integration test) asserting that combining valid search/filter/sort params with paging still returns the correct page slice and that `meta.total` equals the distinct matched count (not inflated by tag joins)

**Independent test criteria (US4)**: A query with search + filters + sort + `page`/`limit` returns the correct ordered, owner-scoped slice and an accurate `total`/`totalPages` regardless of how many tags a snippet has.

---

## Phase 7: [US5] Empty Results & Out-of-Range Pages (Spec Requirement 6)

**Goal**: Edge conditions return HTTP 200 with accurate `meta`, never errors.

- [ ] T014 [US5] Add/extend `find-snippet.service.spec.ts` for empty set: `total=0` → `totalPages=0`, `hasNextPage=false`, `hasPreviousPage=false`, `data=[]`
- [ ] T015 [US5] Add/extend `find-snippet.service.spec.ts` for out-of-range `page` (e.g., `page=999` with 3 real pages): `data=[]`, `meta.page` echoes `999`, `hasNextPage=false`, `hasPreviousPage=true`, no error
- [ ] T016 [P] [US5] Add/extend `snippet.controller.spec.ts` integration asserting `GET /api/v1/snippets` with an empty dataset returns 200 + `data: []` + `total:0`, and `?page=999` returns 200 + empty `data` + accurate `meta` (never 404)

**Independent test criteria (US5)**: Empty result and over-scrolled result both return HTTP 200 with an empty `data` array and a fully populated, accurate `meta`.

---

## Phase 8: [US6] Stability & Predictability for Frontend (Spec Requirement 7)

**Goal**: The response contract stays identical across all cases and is documented for frontend consumption.

- [ ] T017 [US6] Confirm the response envelope shape (`{ data, meta }`) is identical for success/empty/out-of-range; confirm paging params remain `page`/`limit` (no rename to `pageSize`/`offset`)
- [ ] T018 [P] [US6] Add a Swagger note / example in `snippet.controller.ts` (`@ApiResponse` / `@ApiQuery` for `page`, `limit`) documenting `hasNextPage`/`hasPreviousPage` so frontend consumers see the stable contract at `/docs`

**Independent test criteria (US6)**: Swagger at `/docs` exposes the extended `meta` shape; the JSON contract is stable and backward compatible with existing consumers.

---

## Phase 9: Polish & Cross-Cutting

- [ ] T019 Run `pnpm lint && pnpm typecheck` and fix any issues introduced by the DTO/interface/service changes
- [ ] T020 Run `pnpm test` and ensure all new and existing pagination/snippet tests pass
- [ ] T021 [P] Update `AGENTS.md` `AGENTS.md` note (or open follow-up) reconciling the documented `limit = 10` with the implemented default `20` so the doc drift flagged in the spec is resolved deliberately (no code change to default)

---

## Dependencies (story completion order)

```
Phase 1 (Setup)
   └─> Phase 2 (Foundational: PaginationMetaDto + interface)   [blocks all US phases]
          └─> Phase 3 [US1] Response Metadata Shape             [core; others verify/compose]
                 ├─> Phase 4 [US2] Query Params & Defaults      (independent of US1 logic; both need Phase 2)
                 ├─> Phase 5 [US3] Validation & Errors          (needs Phase 2 DTO)
                 ├─> Phase 6 [US4] Search/Filter/Sort Compose   (needs Phase 2 + works with 002)
                 ├─> Phase 7 [US5] Empty & Out-of-Range         (needs Phase 3 meta logic)
                 └─> Phase 8 [US6] Stability & Docs             (needs Phase 3 meta shape)
                        └─> Phase 9 Polish (lint, typecheck, test, doc drift)
```

Phase 2 must complete before any US phase. US3/US4/US5/US6 can run in parallel after Phase 2; US5 and US6 additionally depend on US1's meta assembly.

---

## Parallel Execution Examples

- **After Phase 2**: T008/T009 (US2), T010/T011 (US3), T012/T013 (US4) are independent and can be done in parallel by different agents/files.
- **Within US1**: T007 (service spec) can be written in parallel with T005/T006 (implementation) since the spec defines the expected `meta` shape.
- **Polish**: T019 (lint/typecheck) and T021 (doc drift) are independent; T020 (test) depends on all implementation tasks completing.

---

## Implementation Strategy (MVP First)

- **MVP scope**: Phase 2 + Phase 3 [US1] (extend `PaginationMetaDto`, interface, and `meta` assembly) delivers the core value — a stable, complete pagination `meta` with next/previous flags — and is independently testable.
- **Incremental delivery**: US2/US3 verify already-implemented behavior (low risk). US4 documents composition with `002`. US5/US6 harden edge cases and docs. Polish ensures quality gates pass.
- Each phase is a complete, testable increment; the contract remains backward compatible throughout.

---

## Format Validation

All tasks follow the required checklist format `- [ ] T<id> [P?] [US?] Description with file path`. Setup and Foundational phases carry no story label; user-story phases (3–8) carry the correct `[USn]` label; parallelizable tasks carry `[P]`.
