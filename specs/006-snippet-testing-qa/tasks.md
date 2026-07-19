# Tasks: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Plan**: specs/006-snippet-testing-qa/plan/IMPL_PLAN.md
**Spec**: specs/006-snippet-testing-qa/spec.md
**Test Contract**: specs/006-snippet-testing-qa/plan/contracts/test-contract.md
**Status**: Draft
**Created**: 2026-07-19

---

## Context

This feature delivers the **backend test layer** for the `src/snippet/` module (features `001`–`005`). Scope is backend-only: unit tests (services/guards with mocked repositories) and integration tests (HTTP → controller → service → **mocked repository**, no external database). "Done" = every "Must" spec requirement has a passing test and `npm run test` is green.

**Tech**: NestJS 11, TypeScript, TypeORM, Jest, `@nestjs/testing`. Jest picks up `*.spec.ts` under `src/` (config in `package.json`). Repositories are mocked via `getRepositoryToken(Entity)`.

**Existing test coverage** (already present, to be extended/hardened): `create-snippet.service.spec.ts`, `delete-snippet.service.spec.ts`, `find-snippet.service.spec.ts`, `resolve-tags.service.spec.ts`, `update-snippet.service.spec.ts`, `snippet-ownership.guard.spec.ts`, `snippet-logging.interceptor.spec.ts`, `snippet.controller.spec.ts`.

**⚠️ Implementation prerequisites**: Public sharing (spec `004`) and the dashboard (spec `005`) are **not yet implemented** in `src/snippet/` (no `public-snippet.*`, no `dashboard.*`, no `shareSlug` column). Tasks that test those behaviors (Phase 6, Phase 7) are **blocked** until their feature code exists. They are included here for completeness and marked `[BLOCKED-BY-IMPL]`.

**Commands**: `npm run test` (full suite), `npm run test -- snippet` (module only), `npm run test:cov` (informational coverage), `npm run lint`.

---

## Phase 1: Setup

- [ ] T001 Confirm the suite runs green as-is: `npm run test -- snippet` and `npm run lint`
- [ ] T002 Create the shared fixtures directory `src/snippet/test/factories/` and confirm Jest resolves files under it (path is inside `rootDir: src`)

---

## Phase 2: Foundational — Shared Test Fixtures (blocking prerequisite)

**Purpose**: Reusable builders so every suite avoids duplicated setup (Spec Req 8).

- [ ] T003 [P] Add `src/snippet/test/factories/user.factory.ts` — `makeUser(overrides?)` returning `{ id, email, isActive, emailVerified }`; export a distinct `makeOwner()` and `makeOtherUser()` with different ids for ownership-isolation tests
- [ ] T004 [P] Add `src/snippet/test/factories/tag.factory.ts` — `makeTag(overrides?)` returning a `Tag` with a unique default `name`
- [ ] T005 [P] Add `src/snippet/test/factories/snippet.factory.ts` — `makeSnippet(overrides?)` returning a `Snippet` with all required fields, defaults (`visibility: private`, `favorite: false`), optional `tags`, `shareSlug`, and explicit `ownerId`
- [ ] T006 [P] Add `src/snippet/test/factories/repository.mock.ts` — a helper producing a mocked `Repository<T>` (`find`, `findOne`, `save`, `remove`, `count`, `createQueryBuilder`) plus a chainable QueryBuilder stub that records `where`/`andWhere`/`orderBy`/`skip`/`take`/`getManyAndCount`

**Independent test criteria (Phase 2)**: factories import cleanly and are consumed by at least one existing spec without duplicated inline fixture setup.

**⚠️ CHECKPOINT**: Test-area work below may begin once fixtures exist.

---

## Phase 3: Ownership Enforcement (Spec Req 5 — HIGH VALUE, P1)

**Goal**: Non-owner is indistinguishable from missing (uniform 404, never 403); public visibility grants no private-API access.

- [ ] T007 [US-Ownership] Harden `src/snippet/guards/snippet-ownership.guard.spec.ts`: owner allowed; non-owner rejected identically to missing resource; assert 404 (not 403) semantics
- [ ] T008 [P] [US-Ownership] Extend `src/snippet/snippet.controller.spec.ts`: `GET`/`PATCH`/`DELETE /snippets/:id` by a non-owner returns the same 404 as a missing id
- [ ] T009 [P] [US-Ownership] In `find-snippet.service.spec.ts`, assert every query is scoped to the authenticated `ownerId` (no cross-user rows), including list, search, and filtered queries

**Independent test criteria**: a non-owner cannot read/modify another user's snippet through any private endpoint, and receives an identical 404 to a non-existent resource.

---

## Phase 4: Validation & Error Paths (Spec Req 6 — HIGH VALUE, P1)

**Goal**: 400/401/404/500 contract is enforced and structured.

- [ ] T010 [P] [US-Validation] Extend `src/snippet/snippet.controller.spec.ts`: invalid create/update body → 400 with `message` + `errors[]` (`field`, `message`); unknown fields rejected by `ValidationPipe` whitelist
- [ ] T011 [P] [US-Validation] Add query-validation cases (in controller spec or a `find-snippets-query.dto.spec.ts`): invalid `sortBy`/`sortOrder`/`visibility` enums → 400; `page=0`, `page=abc`, `limit=0`, `limit=101` → 400; valid bounds coerce correctly
- [ ] T012 [P] [US-Validation] Assert unauthenticated request to a protected endpoint → 401 before any service/query runs (guard order)
- [ ] T013 [P] [US-Validation] Assert missing/forbidden → 404 uniform, and that unexpected service errors surface as 500 without leaking internals

**Independent test criteria**: every invalid-input and unauthorized path returns the documented status with the structured error shape.

---

## Phase 5: Empty-State & No-Results (Spec Req 7 — HIGH VALUE, P1)

**Goal**: Empty/zero-match sets are valid 200 responses, never 404.

- [ ] T014 [P] [US-Empty] Extend `find-snippet.service.spec.ts` / controller spec: no-match query → 200 with `data: []`, `total: 0`
- [ ] T015 [P] [US-Empty] Out-of-range `page` (beyond `totalPages`) → 200 with `data: []` and accurate `meta` (`page` echoed, `hasNextPage=false`, `hasPreviousPage=true`)
- [ ] T016 [P] [US-Empty] Conflicting filters (e.g., `visibility=public` + `favoritesOnly=true` with none) → 200 empty, not an error

**Independent test criteria**: no valid query ever returns 404 for an empty result; `meta` remains accurate on empty pages.

---

## Phase 6: Search / Filter / Sort / Pagination (Spec Req 3 — P2)

**Goal**: Query-engine composition (002) and pagination contract (003) are covered at unit + integration level.

- [ ] T017 [US-Query] Extend `find-snippet.service.spec.ts`: search matches title/description/language/tag (case-insensitive, partial); multiple tokens combined with AND; empty/whitespace search ignored
- [ ] T018 [P] [US-Query] Language filter (single/multi) matches case-insensitively via `IN`; tag filter uses OR within facet and AND across facets; `visibility` (`all`/`public`/`private`) and `favoritesOnly` restrict correctly
- [ ] T019 [P] [US-Query] All four sort presets map to correct `sortBy`/`sortOrder`; assert `orderBy` called accordingly
- [ ] T020 [P] [US-Query] Pagination: default `page=1`/`limit=20`; `skip`/`take` offsets correct; `meta` contains `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`; `hasNextPage = page < totalPages`; `hasPreviousPage = page > 1`; `totalPages=0` only when `total=0`
- [ ] T021 [P] [US-Query] Composition: pagination applied on top of search+filter+sort without altering their semantics; `total` reflects the filtered set (not inflated by tag joins)

**Independent test criteria**: each facet, sort preset, and pagination field is asserted against the QueryBuilder stub and/or HTTP response.

---

## Phase 7: Tag Resolution & Cleanup (Spec Req 1 — P2)

**Goal**: Create-and-associate and orphan pruning are correct.

- [ ] T022 [P] [US-Tags] Extend `resolve-tags.service.spec.ts`: missing tags created and associated; existing tags reused (no duplicates)
- [ ] T023 [P] [US-Tags] Add `src/snippet/services/tag-cleanup.service.spec.ts`: orphaned tags pruned; in-use tags retained; removing a tag from a snippet does not delete a still-referenced tag

**Independent test criteria**: tag creation/association and orphan cleanup behave correctly with a mocked repository.

---

## Phase 8: Dashboard Aggregates (Spec Req from 005 — P2) `[BLOCKED-BY-IMPL]`

**Goal**: Dashboard counts/rankings are correct and owner-scoped.

> **Blocked**: requires the dashboard service/controller (spec `005`) to exist in `src/snippet/`.

- [ ] T024 [BLOCKED-BY-IMPL] [US-Dashboard] Add `src/snippet/services/dashboard.service.spec.ts`: `totalCount`, `publicCount`, `privateCount`, `favoriteCount` correct and `total = public + private`; owner-scoped only
- [ ] T025 [P] [BLOCKED-BY-IMPL] [US-Dashboard] Top languages sorted desc, `null` excluded, max 10, ties all included; top tags sorted desc
- [ ] T026 [P] [BLOCKED-BY-IMPL] [US-Dashboard] Recent activity ordered most-recent-first; zero-state (no snippets) → all counts `0` and empty arrays
- [ ] T027 [P] [BLOCKED-BY-IMPL] [US-Dashboard] Integration: `GET /api/v1/dashboard` → 200 with correct aggregates for the authenticated owner; 401 unauthenticated

**Independent test criteria**: aggregation math and zero-state are correct, scoped to the authenticated user only.

---

## Phase 9: Public Sharing & Slug Transitions (Spec Req from 004 — P2) `[BLOCKED-BY-IMPL]`

**Goal**: Slug generation/retention and unauthenticated public read are covered.

> **Blocked**: requires `shareSlug` column, slug generator, and `public-snippet` service/controller (spec `004`) to exist.

- [ ] T028 [BLOCKED-BY-IMPL] [US-Public] Extend `update-snippet.service.spec.ts`: first `private→public` (null slug) generates a URL-safe slug exactly once; already-public keeps slug (idempotent); `public→private` retains slug; re-publish reuses it
- [ ] T029 [P] [BLOCKED-BY-IMPL] [US-Public] Slug generator spec: length 10, matches `^[a-z0-9-]+$`, distinct across many generations; collision on unique-violation triggers regenerate/retry
- [ ] T030 [P] [BLOCKED-BY-IMPL] [US-Public] `public-snippet.service.spec.ts`: public slug returns public-safe DTO (no `id`, `ownerId`, owner identity, `favorite`); private/deleted/unknown → identical generic `NotFoundException`
- [ ] T031 [P] [BLOCKED-BY-IMPL] [US-Public] `public-snippet.controller.spec.ts`: `GET /api/v1/public/snippets/:slug` → 200 no-auth for public; 404 for private/deleted/unknown with no case leak

**Independent test criteria**: slug is stable/idempotent across transitions; the public endpoint needs no auth and never leaks owner-identifying fields or which not-found case occurred.

---

## Phase 10: Integration Suite & Polish

- [ ] T032 [US-Integration] Add `src/snippet/snippet.integration.spec.ts`: boot `SnippetModule` via `Test.createTestingModule` with **mocked repositories** and a stubbed auth context; cover create (201/400), list (200 + meta), get-by-id (200/404), patch (200/404/400), delete (200/404)
- [ ] T033 [P] Confirm no duplicated fixture setup remains — refactor existing specs to consume `test/factories/*` (Spec Req 8)
- [ ] T034 Run full quality gate: `npm run lint && npm run test`
- [ ] T035 [P] Generate informational coverage (`npm run test:cov`) and confirm high-value paths (ownership, validation, empty-state, query, slug) are exercised — no percentage gate

---

## Dependencies & Completion Order

- **Phase 1 (Setup)** → **Phase 2 (Fixtures)** precede all test-area work.
- **Phases 3–5** (ownership, validation, empty-state) are the highest-value P1 blocks and depend only on Phase 2 — do these first.
- **Phases 6–7** (query engine, tags) depend on Phase 2; independent of 3–5.
- **Phase 8 (dashboard)** and **Phase 9 (public sharing)** are `[BLOCKED-BY-IMPL]` — start only after their feature code (specs 005 / 004) is implemented.
- **Phase 10 (integration + polish)** depends on all unblocked phases.

```
Setup → Fixtures → ├─ Ownership (P1) ─┐
                   ├─ Validation (P1) ─┤
                   ├─ Empty-State (P1) ┤→ Integration → Polish
                   ├─ Query (P2) ──────┤
                   ├─ Tags (P2) ───────┤
                   ├─ Dashboard [BLOCKED] ─┘
                   └─ Public Sharing [BLOCKED]
```

---

## Parallel Execution Opportunities

- **Phase 2**: T003 ∥ T004 ∥ T005 ∥ T006 (independent factory files).
- **Phase 3**: T008 ∥ T009 after T007.
- **Phase 4**: T010 ∥ T011 ∥ T012 ∥ T013.
- **Phase 5**: T014 ∥ T015 ∥ T016.
- **Phase 6**: T018 ∥ T019 ∥ T020 ∥ T021 after T017.
- **Phase 7**: T022 ∥ T023.
- **Phase 8**: T025 ∥ T026 ∥ T027 after T024.
- **Phase 9**: T029 ∥ T030 ∥ T031 after T028.
- **Phase 10**: T033 ∥ T035.

---

## Implementation Strategy

- **MVP test layer**: Phase 1 + Phase 2 + **Phases 3–5** (ownership, validation, empty-state) cover the security- and contract-critical behaviors — ship these first.
- **Increment 2**: Phases 6–7 (query engine + tags) round out the search/pagination coverage.
- **Increment 3**: Phases 8–9 once the dashboard and public-sharing features are implemented; then Phase 10 integration + polish and the final quality gate.
