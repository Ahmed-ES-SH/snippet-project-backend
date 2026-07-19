# Snippet Module Testing & QA Specification

**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Feature Number**: 006
**Module**: `src/snippet/`
**Composes with**: `001-snippet-management`, `002-snippet-search-query-engine`, `003-snippet-pagination`, `004-public-snippet-sharing`, `005-dashboard-api`

---

## Overview

This feature defines the **backend test and QA layer** for the Snippet module. It is not a product feature — it is the quality gate that proves the behaviors described in specs `001` through `005` work correctly and stay correct as the code evolves.

The test layer covers the authenticated CRUD API, the search/query engine, pagination, public sharing, and the dashboard aggregation. It is scoped strictly to the backend (NestJS) and uses the project's existing conventions: Jest, `@nestjs/testing`, mocked repositories/services for unit tests, and a test database (or repository-level integration) for end-to-end controller/repository behavior.

The plan is deliberately tuned for a **solo developer on a portfolio project**: high-value tests first, clear and maintainable over exhaustive, no new tooling or infrastructure beyond what the project already uses.

---

## Clarifications

### Session 2026-07-19

- Q: What execution strategy should integration tests use? → A: In-memory / mocked repository strategy (no external database; fastest, simplest, fits the portfolio scope).
- Q: What coverage target defines "done"? → A: No enforced coverage percentage; "done" means all "Must" tests pass and the full suite is green.

---

## Scope

### In Scope

- Unit tests for service-layer logic (create, find, update, delete, resolve-tags, tag-cleanup, dashboard aggregation, slug generation).
- Integration tests for controller behavior and repository/query-builder behavior.
- Test coverage for: search (full-text + tokens), filtering (language, tags, visibility, favorites), sorting, pagination, public sharing (slug + read endpoint), and dashboard data.
- Ownership enforcement tests (owner-only access; uniform 404 for non-owner / missing / private).
- Validation and error-path tests (400 structured errors, 401 unauthenticated, 404 uniform, 500 safe).
- Slug generation and visibility-transition tests (first publish, idempotent re-publish, unpublish retention).
- Empty-state and no-results tests (empty collections are valid 200, never 404).
- A recommended test structure and organization.

### Out of Scope

- Frontend tests (component, e2e browser).
- Performance/load testing beyond a basic sanity check.
- Mutation testing, contract/consumer testing (Pact), or additional CI tooling.
- New test infrastructure (no extra frameworks, no separate search service, no external index).
- Coverage of non-snippet modules (auth, user, mail) beyond what is needed to boot the test app.

---

## User Scenarios & Testing

For a test layer, the "actors" are the test author and the CI pipeline. The scenarios below describe what each test suite must prove.

### Primary Testing Scenario (Happy Paths)

1. A unit test verifies a service method produces the expected output for a valid input (mocked repository).
2. An integration test verifies the controller returns the expected HTTP status and body for a valid request.
3. An integration test verifies the repository/query-builder returns correctly filtered, sorted, and paginated results.

### Alternate Testing Scenarios

- **Ownership**: A non-owner request is rejected identically to a missing resource (uniform 404).
- **Validation**: Invalid query/body fields produce 400 with field-level `errors`.
- **Unauthenticated**: A request without a valid token is rejected before any query runs (401).
- **Empty / no-results**: A valid query with zero matches returns 200 with `data: []` and `total: 0`, never 404.
- **Visibility transitions**: Publishing generates a slug once; toggling private→public reuses it; private slug returns 404 on the public route.
- **Public route**: The public read endpoint needs no JWT and never leaks owner identity or favorite state.

### Testing Scenarios (Coverage Checklist)

- Unit: create-snippet service maps DTO → entity and delegates tag resolution.
- Unit: update-snippet service applies partial updates and triggers slug generation only on first public transition.
- Unit: find-snippet service composes search + filters + sorting + pagination into a QueryBuilder correctly.
- Unit: resolve-tags / tag-cleanup services create missing tags and prune orphans correctly.
- Unit: dashboard service computes counts, top languages, and top tags from the owner's snippets only.
- Unit: slug generation produces URL-safe, unique, stable slugs and is idempotent.
- Integration: `POST /api/v1/snippets` creates and returns snippet; 400 on invalid body.
- Integration: `GET /api/v1/snippets` honors search/filter/sort/page/limit and returns correct `meta`.
- Integration: `GET /api/v1/snippets/:id` returns 404 uniformly for missing/forbidden.
- Integration: `PATCH /api/v1/snippets/:id` toggles visibility and (re)uses `shareSlug`; enforces ownership.
- Integration: `DELETE /api/v1/snippets/:id` removes snippet; 404 uniformly for missing/forbidden.
- Integration: `GET /api/v1/public/snippets/:slug` serves public snippets, 404 for private/unknown/deleted, no auth required.
- Integration: `GET /api/v1/dashboard` returns correct aggregates and zero-state for empty collections.
- Edge: out-of-range `page`, over/under `limit`, invalid enums → 400.
- Edge: empty search string ignored; multi-tag OR within facet, AND across facets.
- Edge: tie-breaking in language/tag rankings is stable.

---

## Functional Requirements

> Each requirement below is a **test-coverage requirement**. Its acceptance criteria are the test cases that must exist and pass. "Must" items are the high-value core; "Should" items broaden coverage.

### Requirement 1: Unit Tests for Service Logic

**Description**: Every snippet service has unit tests with repositories and dependent services mocked, verifying business logic in isolation.
**Priority**: Must

#### Acceptance Criteria

- [ ] `CreateSnippetService` tests: builds entity from DTO, assigns owner, defaults visibility/favorite, delegates tag resolution, returns created snippet.
- [ ] `UpdateSnippetService` tests: partial update leaves other fields intact, updates timestamp, triggers slug logic on visibility change, does not regenerate existing slug.
- [ ] `FindSnippetService` tests: builds QueryBuilder with correct `where` clauses for owner, search tokens (AND across tokens, across title/description/language/tag), language IN, tag OR, visibility, favorites-only; applies sort and pagination offsets.
- [ ] `DeleteSnippetService` tests: removes snippet and tag relationships; idempotent 404 for missing/forbidden.
- [ ] `ResolveTagsService` / `TagCleanupService` tests: creates missing tags, associates them, and prunes orphaned tags without deleting in-use ones.
- [ ] `DashboardService` tests: computes total/public/private/favorite counts, top languages (null excluded, max 10, sorted desc), top tags (sorted desc), recent activity (most recent first), all scoped to owner.

### Requirement 2: Integration Tests for Controller & Repository

**Description**: Controller and repository behavior is verified through the NestJS test module using an in-memory / mocked repository strategy, exercising the full HTTP → controller → service → repository path without an external database.
**Priority**: Must

#### Acceptance Criteria

- [ ] Test module boots with `SnippetModule` and mocked auth/user dependencies as needed.
- [ ] `POST /api/v1/snippets` returns 201 with the created snippet and 400 on invalid body.
- [ ] `GET /api/v1/snippets` returns 200 with `data` and `meta`; reflects search/filter/sort/page/limit from the query.
- [ ] `GET /api/v1/snippets/:id` returns 200 for owner, 404 uniformly for missing or non-owner.
- [ ] `PATCH /api/v1/snippets/:id` returns 200 with updated snippet; 404 uniformly for missing/non-owner; 400 on invalid body.
- [ ] `DELETE /api/v1/snippets/:id` returns 200/204 on success; 404 uniformly for missing/non-owner.
- [ ] `GET /api/v1/dashboard` returns 200 with correct aggregates for the authenticated owner.
- [ ] Unauthenticated requests to protected endpoints return 401 before any query runs.

### Requirement 3: Search, Filtering, Sorting, Pagination Coverage

**Description**: The query engine and pagination behaviors from `002` and `003` are covered at both unit (QueryBuilder composition) and integration (HTTP response + `meta`) levels.
**Priority**: Must

#### Acceptance Criteria

- [ ] Search matches title, description, language, and tag name (case-insensitive, partial).
- [ ] Multiple search tokens are combined with AND; empty/whitespace search is ignored.
- [ ] Language filter (single/multi) matches case-insensitively via IN.
- [ ] Tag filter (single/multi) uses OR within facet and AND across facets.
- [ ] `visibility` filter (`all`/`public`/`private`) works; `favoritesOnly` restricts correctly.
- [ ] All four sort presets map to correct `sortBy`/`sortOrder`.
- [ ] `page` default 1, `limit` default 20 (bounded 1–100); invalid `page`/`limit` return 400.
- [ ] `meta` always contains `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`; `hasNextPage = page < totalPages`; `hasPreviousPage = page > 1`; `totalPages = 0` only when `total = 0`.
- [ ] Pagination composes with search/filter/sort without altering their semantics.

### Requirement 4: Public Sharing Coverage

**Description**: Slug generation, visibility transitions, and the unauthenticated public read endpoint from `004` are covered.
**Priority**: Must

#### Acceptance Criteria

- [ ] Publishing (first transition to `public`) generates a URL-safe `shareSlug` exactly once.
- [ ] Re-publishing an already-public snippet does not regenerate the slug.
- [ ] Unpublishing (public→private) retains the `shareSlug`; the old URL now returns 404.
- [ ] Re-publishing after unpublish reuses the retained slug.
- [ ] `GET /api/v1/public/snippets/:slug` returns the snippet for a public slug with no auth.
- [ ] The public endpoint returns a uniform 404 for private, deleted, and unknown slugs.
- [ ] The public response never includes owner identity, `ownerId`, or `favorite`.
- [ ] Slug uniqueness/collision is handled (generated slug does not collide with an existing one).
- [ ] Ownership is still enforced on the private CRUD API regardless of visibility.

### Requirement 5: Ownership Enforcement

**Description**: All protected operations verify ownership and return a uniform 404 for missing or forbidden resources (no 403, no existence leakage).
**Priority**: Must

#### Acceptance Criteria

- [ ] A non-owner receives the same 404 as a missing resource for `GET`, `PATCH`, `DELETE` by id.
- [ ] Visibility=`public` grants no read/write access through the private API to non-owners.
- [ ] Every protected handler is gated by the ownership guard / service-level owner check in integration tests.
- [ ] Cross-user data never leaks: a user's list, search, and dashboard contain only their own snippets.

### Requirement 6: Validation & Error-Path Tests

**Description**: Input validation and error responses follow the structured contract from `001` and the query-engine specs.
**Priority**: Must

#### Acceptance Criteria

- [ ] Invalid request bodies return 400 with `message` and `errors[]` (each with `field` and `message`).
- [ ] Invalid query enums (e.g., `sortOrder`, `visibility`) return 400 with field-level errors.
- [ ] Invalid paging (`page=0`, `page=abc`, `limit=0`, `limit>100`) returns 400.
- [ ] Unauthenticated requests to protected endpoints return 401.
- [ ] Missing/forbidden resources return 404 (uniform); server errors return 500 without internal details.
- [ ] Global `ValidationPipe` whitelist/forbidNonWhitelisted behavior is exercised (unknown fields rejected).

### Requirement 7: Empty-State & No-Results Tests

**Description**: Empty and zero-match result sets are valid and never surfaced as errors.
**Priority**: Must

#### Acceptance Criteria

- [ ] `GET /api/v1/snippets` with no matches returns 200 with `data: []` and `total: 0`.
- [ ] Out-of-range `page` returns 200 with `data: []` and accurate `meta` (no error).
- [ ] Dashboard for a user with zero snippets returns all counts `0` and empty arrays.
- [ ] Conflicting filters (e.g., `visibility=public` + `favoritesOnly` with none) return 200 with empty data, not an error.

### Requirement 8: Recommended Test Structure & Organization

**Description**: Tests are organized to match the module layout, keep suites small and readable, and make high-value tests easy to find and run.
**Priority**: Should

#### Acceptance Criteria

- [ ] Each service has a co-located `*.service.spec.ts` (e.g., `services/find-snippet.service.spec.ts`).
- [ ] Controller tests live in `snippet.controller.spec.ts` (or split per concern if it grows).
- [ ] A dedicated integration test file (e.g., `snippet.integration.spec.ts`) covers HTTP↔repository flows.
- [ ] Public-sharing and dashboard behaviors have clearly named describe blocks (or separate spec files) so coverage is discoverable.
- [ ] Shared test factories/builders (e.g., `test/factories/snippet.factory.ts`) create fixtures without duplication.
- [ ] Unit tests mock repositories/services; integration tests use an in-memory / mocked repository strategy (no external database) with seeded fixtures and cleanup between tests.
- [ ] High-value tests (ownership, validation, empty-state, slug transitions) are prioritized and grouped first within their suites.

---

## Success Criteria

- Every "Must" functional requirement above has at least one passing test case.
- The full backend test suite runs to completion in a single command with zero failures.
- A solo developer can run the entire suite locally and in CI with the project's existing tooling.
- Test coverage is concentrated on the behaviors that, if broken, would be user-visible: ownership, validation, public sharing, pagination, and empty states.
- Test code is readable and maintainable: suites are small, fixtures are shared, and there is no duplicated setup logic.

### Definition of Done

- No enforced minimum coverage percentage. "Done" is met when **all "Must" test-coverage requirements have passing tests and the full backend suite is green** in a single run.
- Coverage is assessed qualitatively by behavior (high-value paths covered), not by a numeric gate.

---

## Key Entities Under Test

### Snippet

- Identifier, title, description, source code, language, visibility (`public`/`private`), favorite, owner, tags, `shareSlug`, created/updated timestamps (see `001`–`004`).

### Tag

- Identifier, name, associated snippets (see `001`).

### Dashboard Aggregate

- `totalCount`, `publicCount`, `privateCount`, `favoriteCount`, top languages, top tags, recent activity (see `005`).

### Test Fixtures

- Owner user, another (non-owner) user, sample snippets across visibilities/languages/tags, slugs.

---

## Test Priorities (High-Value First)

1. **Ownership enforcement** — security-critical; uniform 404 for missing/forbidden.
2. **Validation & error paths** — 400/401/404/500 contract.
3. **Public sharing & slug transitions** — slug generation idempotency and public read isolation.
4. **Empty-state & no-results** — 200 with empty data, never 404.
5. **Search / filter / sort / pagination** — composition and `meta` correctness.
6. **Dashboard aggregates** — counts and rankings scoped to owner.
7. **Tag resolution / cleanup** — correctness of create-and-associate and orphan pruning.

---

## Assumptions

- The project already uses Jest and `@nestjs/testing`; no new test framework is introduced.
- Integration tests use an **in-memory / mocked repository strategy** (no external database). Repositories are mocked or backed by an in-memory data source so the full controller→service→repository path is exercised without provisioning infrastructure. The suite never depends on the production database.
- Auth/user modules can be mocked or stubbed to provide the authenticated user context for integration tests.
- Default pagination values follow the implemented contract: `page` default `1`, `limit` default `20`, max `100` (per `003`).
- Slug length default is 10 characters (per `004`).
- Test data is isolated per test (cleanup or transactions) so suites are order-independent.

---

## Dependencies

- Snippet module implementation (`001`–`005`).
- NestJS testing utilities and Jest.
- A test database / repository strategy.
- Auth context (mocked or stubbed) for protected endpoints.

---

## Out of Scope

- Frontend/UI testing.
- Load, performance, and mutation testing.
- Additional CI/CD or coverage-gating tooling beyond the project baseline.
- Testing of non-snippet modules except as needed to boot the test app.
