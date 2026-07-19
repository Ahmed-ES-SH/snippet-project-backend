# Research: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Created**: 2026-07-19

---

## Topic 1 — Integration Test Execution Strategy (External DB vs In-Memory)

**Decision**: Use an **in-memory / mocked repository strategy** (no external database).

**Rationale**:
- The spec constraint is "no unnecessary tooling or infrastructure" and "realistic for a solo developer / portfolio project."
- Mocked repositories (via `getRepositoryToken(Snippet)`) and an in-memory data stand-in let the full HTTP → controller → service → repository path be exercised without provisioning Postgres.
- Keeps the suite runnable with a single `npm run test` command locally and in CI.

**Alternatives considered**:
- Real shared test Postgres — most realistic SQL/ILIKE behavior, but requires a managed test DB connection and adds CI setup cost.
- Testcontainers Postgres — closest to prod, but heaviest setup; overkill for a portfolio project.

**Implication for SQL-specific behavior**: `ILIKE` and `QueryBuilder` composition cannot be fully validated against real Postgres in this mode. Mitigation: unit-test the QueryBuilder assembly by asserting on the generated query / spied repository arguments, and document that production-like SQL behavior is covered by the running app, not the automated suite.

---

## Topic 2 — Coverage Target / Definition of Done

**Decision**: **No enforced coverage percentage**. "Done" = all "Must" test-coverage requirements pass and the suite is green.

**Rationale**:
- For a solo portfolio project, an enforced % gate adds CI friction without guaranteeing the right behaviors are covered.
- The spec already prioritizes high-value, user-visible paths (ownership, validation, public sharing, pagination, empty states).

**Alternatives considered**:
- Enforced 80% line/branch threshold gated in CI — strong signal but can incentivize low-value tests.
- Module-scoped minimum (e.g., 70% of `src/snippet`) reported but not gating — a middle ground; still optional and not adopted to keep the gate behavior-free.

---

## Topic 3 — NestJS Unit Testing Best Practices

**Findings**:
- Build the testing module with `Test.createTestingModule(...).compile()`; override providers with `provider.useValue` mocks.
- Mock repositories using `getRepositoryToken(Entity)` and a hand-rolled stub exposing `find`, `findOne`, `save`, `createQueryBuilder`, etc.
- Use `jest.spyOn` on services to assert delegation and avoid deep chains.
- Keep mocks at the repository boundary so service logic is tested in isolation.

---

## Topic 4 — Controller Integration Without a DB

**Findings**:
- Provide mocked service-layer providers to the controller's `TestingModule`; this exercises guards (e.g., `JwtAuthGuard`, `RolesGuard`), `ValidationPipe`, and response serialization.
- For the unauthenticated public endpoint, omit the auth stub so the `@Public()` decorator / guard bypass is verified.
- Assert HTTP status, response `data`/`meta` shape, and structured error bodies.

---

## Topic 5 — Shared Test Fixtures (Factory Pattern)

**Findings**:
- A `test/factories/` directory with builder functions (`makeSnippet`, `makeTag`, `makeUser`) centralizes fixture creation.
- Factories return fully-formed objects with sensible defaults and accept partial overrides, removing duplicated `new Snippet()` setup across suites.
- Fixtures are created per-test (no shared mutable state) to keep suites order-independent.

---

## Topic 6 — QueryBuilder Composition Testing

**Findings**:
- `FindSnippetService` builds a `QueryBuilder` via injected repository `createQueryBuilder`. Mock `createQueryBuilder` to return a chainable stub that records called methods (`where`, `andWhere`, `orderBy`, `skip`, `take`).
- Assert the correct predicates are applied for: owner scoping, search tokens (AND across tokens, across title/description/language/tag), language `IN`, tag `OR`, visibility, favorites-only, sort mapping, and pagination offsets.
- This validates query logic without a live database.
