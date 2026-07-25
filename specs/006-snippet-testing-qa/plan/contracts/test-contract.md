# Test Contract: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Created**: 2026-07-19

> Defines the non-negotiable structure and behavior every test suite in this feature must follow. This is the contract the implementation is validated against.

---

## 1. File Organization

| File | Type | Scope |
|------|------|-------|
| `src/snippet/services/*.service.spec.ts` | Unit | Service logic, repositories mocked |
| `src/snippet/guards/snippet-ownership.guard.spec.ts` | Unit | Guard decision logic |
| `src/snippet/snippet.controller.spec.ts` | Unit | Controller with mocked services |
| `src/snippet/snippet.integration.spec.ts` | Integration | HTTP → controller → service → mocked repo |
| `src/snippet/test/factories/*.ts` | Fixtures | Shared builders |

## 2. Naming Rules

- Test files: `*.spec.ts` co-located with the unit under test.
- `describe` blocks name the unit: `describe('CreateSnippetService', ...)`.
- `it` statements state the expected behavior: `it('generates a shareSlug only on first transition to public', ...)`.
- Test the *behavior*, not the implementation: assert outputs/HTTP responses, not internal calls (except where delegation must be confirmed).

## 3. Mocking Rules

- Repositories are mocked via `getRepositoryToken(Entity)` and provided as `useValue` stubs.
- Dependent services are mocked the same way; use `jest.spyOn` only to assert delegation.
- No real database, no network, no filesystem access in tests.
- Auth context for protected endpoints is provided by a stub/override, never a real auth provider.

## 4. Required Assertions Per Suite (Must)

### Ownership (`snippet-ownership.guard.spec.ts` + integration)
- Non-owner → same 404 as missing resource (no 403).
- Public visibility grants no private-API access to non-owners.

### Validation & Error Paths (integration)
- Invalid body → 400 with `message` + `errors[]` (`field`, `message`).
- Invalid query enum / paging → 400.
- Unauthenticated protected request → 401.
- Missing/forbidden → 404 uniform; server error → 500 without internals.
- `ValidationPipe` whitelist rejects unknown fields.

### Public Sharing (`update-snippet.service.spec.ts` + integration)
- First `private→public` generates a URL-safe slug exactly once.
- Re-publish keeps slug; unpublish retains slug; re-publish reuses it.
- `GET /api/v1/public/snippets/:slug` returns snippet with no auth; 404 for private/unknown/deleted; response excludes owner identity, `ownerId`, `favorite`.

### Search / Filter / Sort / Pagination (`find-snippet.service.spec.ts` + integration)
- Search across title/description/language/tag (case-insensitive, partial, AND across tokens); empty ignored.
- Language IN (OR within facet), tag OR within facet AND across facets, visibility, favorites-only.
- Four sort presets map correctly; `meta` fields accurate (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPreviousPage`).
- Invalid paging → 400; out-of-range page → 200 empty + correct meta.

### Dashboard (`dashboard.service.spec.ts`)
- Counts correct and `total = public + private`; scoped to owner only.
- Top languages/tags sorted desc, null excluded, max 10, ties included; zero-state returns 0 / empty arrays.

### Empty-State & No-Results (integration)
- List with no matches → 200 `data: []`, `total: 0`.
- Conflicting filters → 200 empty, not error.
- Dashboard zero-state → all zeros, empty arrays.

## 5. Fixture Contract

- Factories in `test/factories/` return objects with sensible defaults + `overrides`.
- Per-test isolation: fixtures created inside the test; no cross-test shared mutable state.
- Distinct owner/non-owner user ids for isolation tests; unique slugs for slug tests.

## 6. Execution Contract

- `npm run test` runs the entire suite green in one invocation.
- No external infrastructure required.
- Coverage report (`npm run test:cov`) is informational only — not a gate.
