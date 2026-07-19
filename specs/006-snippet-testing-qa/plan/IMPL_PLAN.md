# Implementation Plan: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Module**: `src/snippet/`
**Composes with**: `001-snippet-management`, `002-snippet-search-query-engine`, `003-snippet-pagination`, `004-public-snippet-sharing`, `005-dashboard-api`

---

## Technical Context

### Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Framework | NestJS 11 | Project standard (AGENTS.md) |
| Language | TypeScript | Project standard (AGENTS.md) |
| Database | PostgreSQL | Project standard (AGENTS.md) |
| ORM | TypeORM | Project standard (AGENTS.md) |
| Validation | class-validator, class-transformer | Project standard (AGENTS.md) |
| Testing | Jest | Project standard (AGENTS.md) |
| Test Utils | @nestjs/testing | NestJS official testing module |

### Architecture Pattern

Test layer mirrors the feature-first `src/snippet/` module layout:

- **Unit tests** (`.service.spec.ts`) — services with repositories and dependent services mocked.
- **Controller integration tests** (`snippet.controller.spec.ts` / `snippet.integration.spec.ts`) — full HTTP → controller → service → repository path using an in-memory / mocked repository strategy.
- **Shared test fixtures** (`test/factories/`) — reusable builders for snippets, tags, users, and dashboard aggregates.

### Testing Strategy (Resolved in Clarifications)

- **Integration execution**: In-memory / mocked repository strategy (NO external database). Repositories are mocked or backed by an in-memory data source. The suite never depends on the production database. This honors the "no unnecessary tooling or infrastructure" constraint for a solo portfolio project.
- **Definition of Done**: No enforced coverage percentage. "Done" = all "Must" test-coverage requirements have passing tests AND the full backend suite runs green in a single command.

### Authentication in Tests

- Protected endpoints are exercised with a mocked or stubbed auth context (e.g., an overridden `getCurrentUser` / guarded request with a fake JWT payload) so integration tests run without a real auth provider.
- The public read endpoint is tested with no auth context attached.

---

## Constitution Check

No `.specify/memory/constitution.md` is present in this repository. The governing engineering guide is `AGENTS.md`. Evaluating against its stated principles:

| Principle | Status | Notes |
|-----------|--------|-------|
| Keep services small / avoid overengineering | ✅ PASS | Tests mirror thin services; no extra abstractions |
| Prefer composition over large service classes | ✅ PASS | Per-service spec files reflect existing composition |
| Keep controllers thin | ✅ PASS | Controller specs verify coordination only |
| Repository usage via `@InjectRepository` | ✅ PASS | Mocks inject the same token shape |
| Validation: whitelist + forbidNonWhitelisted | ✅ PASS | Validation error-path tests exercise this |
| TypeScript strictness / no `!` on entities | ✅ PASS | Tests use fixture builders, no non-null assertions |
| Section comments / organized files | ✅ PASS | Spec files use `describe` blocks per concern |
| Portfolio-quality, realistic for solo dev | ✅ PASS | High-value tests first; no new tooling |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **NestJS unit testing best practices** — mocking repositories via `getRepositoryToken`, `jest.mock`, and `TestingModule`.
2. **Controller integration testing without a DB** — using mocked providers / in-memory repository stand-ins to exercise guards, pipes, and serialization.
3. **Shared test fixtures** — factory/builder pattern to avoid duplicated setup and keep suites readable.
4. **QueryBuilder testing** — verifying `where`/`andWhere` composition for search/filter/sort/pagination without a live DB (assert on generated QueryBuilder or spy on repository method arguments).

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model (Entities Under Test)

→ See `data-model.md` (the existing `Snippet`, `Tag`, and dashboard aggregate from `001`–`005`; plus test-fixture shape).

### Test Contract

→ See `contracts/test-contract.md` (test file organization, naming, fixture rules, and what each suite must assert).

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Test File Structure

```
src/snippet/
├── snippet.controller.spec.ts          # controller unit (mocked services)
├── snippet.integration.spec.ts         # HTTP → service → repo (mocked repo)
│
├── services/
│   ├── create-snippet.service.spec.ts
│   ├── find-snippet.service.spec.ts
│   ├── update-snippet.service.spec.ts
│   ├── delete-snippet.service.spec.ts
│   ├── resolve-tags.service.spec.ts
│   ├── tag-cleanup.service.spec.ts
│   └── dashboard.service.spec.ts
│
├── guards/
│   └── snippet-ownership.guard.spec.ts
│
└── test/
    └── factories/
        ├── snippet.factory.ts
        ├── tag.factory.ts
        └── user.factory.ts

# Co-located public-sharing / dashboard specs may be added as the
# implementation matures; both are explicitly named describe blocks.
```

### Implementation Order (High-Value First)

1. **Ownership enforcement** — `snippet-ownership.guard.spec.ts` + integration 404-uniform tests.
2. **Validation & error paths** — body/query 400, 401, 404, 500 contract tests.
3. **Public sharing & slug transitions** — `update-snippet.service.spec.ts` slug logic + `GET /public/snippets/:slug` integration.
4. **Empty-state & no-results** — list empty, out-of-range page, dashboard zero-state.
5. **Search / filter / sort / pagination** — `find-snippet.service.spec.ts` QueryBuilder composition + `meta` integration.
6. **Dashboard aggregates** — `dashboard.service.spec.ts` counts/rankings scoped to owner.
7. **Tag resolution / cleanup** — create-and-associate + orphan pruning.

### Build / Run Commands

- `npm run test` — run the full Jest suite.
- `npm run test -- snippet` — run only the snippet test files.
- `npm run test:cov` — optional coverage report (informational only; not gating).

---

## Acceptance (Definition of Done)

- Every "Must" requirement in `spec.md` maps to ≥1 passing test case.
- Full backend suite is green in a single `npm run test` invocation.
- No external database or infrastructure required to run the suite.
- Test code is readable: small suites, shared fixtures, no duplicated setup.
