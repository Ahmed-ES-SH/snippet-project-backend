# Research: Dashboard API

**Feature**: 005-dashboard-api
**Created**: 2026-07-19

> Resolves all technical unknowns from the Technical Context. The spec carried no `NEEDS CLARIFICATION` markers; research here validates the chosen approaches against project conventions and best practice.

---

## Topic 1: Single-endpoint aggregation vs multiple endpoints

- **Decision**: Single `GET /api/v1/dashboard` endpoint returning all sections in one response.
- **Rationale**:
  - Reduces frontend round trips for a portfolio-scale app.
  - Dashboard data is tightly coupled — counts, languages, tags, and activity are all derived from the same snippet collection.
  - A single endpoint simplifies caching, Swagger documentation, and testing.
- **Alternatives considered**:
  - Separate endpoints per section (`/dashboard/counts`, `/dashboard/languages`, etc.): rejected — adds complexity with no meaningful benefit at portfolio scale.

## Topic 2: Query execution strategy

- **Decision**: Execute all four query groups (counts, languages, tags, recent activity) in parallel via `Promise.all()`.
- **Rationale**:
  - All four queries are independent — no data dependency between them.
  - Parallel execution reduces total response latency to the slowest query rather than the sum.
  - At portfolio scale (up to 10,000 snippets), each query is fast; parallel execution keeps the 500ms p95 target easily achievable.
- **Alternatives considered**:
  - Sequential execution: rejected — unnecessarily slower; no benefit since queries are independent.
  - Single complex query with subqueries: rejected — harder to maintain, harder to test, no performance gain at this scale.

## Topic 3: Repository vs QueryBuilder for aggregation

- **Decision**: Use `repository.count()` for simple counts; use `QueryBuilder` for GROUP BY aggregations (languages, tags); use `repository.find()` with `order`/`take` for recent activity.
- **Rationale**:
  - `repository.count()` is the simplest API for counting with WHERE clauses.
  - `QueryBuilder` provides explicit control over GROUP BY, ORDER BY, and LIMIT for aggregation queries.
  - `repository.find()` with options is the cleanest API for ordered, limited selects.
  - This approach follows the project's existing patterns (see AGENTS.md: "Use QueryBuilder for complex queries").
- **Alternatives considered**:
  - Raw SQL queries: rejected — loses TypeORM's type safety and entity mapping.
  - Single aggregation query with window functions: rejected — overcomplicates for portfolio scale.

## Topic 4: Tie-breaking in rankings

- **Decision**: When multiple languages or tags share the same count, order alphabetically by name (ascending).
- **Rationale**:
  - Deterministic ordering prevents confusing reordering on repeated calls.
  - Alphabetical ordering is intuitive and easy to verify in tests.
  - Spec Requirement 2 and 3 explicitly specify alphabetical tie-breaking.
- **Alternatives considered**:
  - Random tie-breaking: rejected — non-deterministic, hard to test.
  - By creation order: rejected — would require a sub-sort on `createdAt` which adds complexity.

## Topic 5: Configurable limits via query parameters

- **Decision**: Support optional query parameters `languagesLimit`, `tagsLimit`, `activityLimit` with defaults (10, 10, 5) and max (25).
- **Rationale**:
  - Defaults provide sensible behavior without configuration.
  - Query parameters allow frontend to request more/fewer items per section.
  - Max 25 prevents abuse and keeps response size bounded.
  - Consistent with the project's pagination approach (AGENTS.md: max limit 100).
- **Alternatives considered**:
  - Fixed limits with no configurability: rejected — less flexible for different dashboard layouts.
  - Request body parameters: rejected — GET requests should not have bodies.

## Topic 6: Dashboard module placement

- **Decision**: New `DashboardModule` (not inside the Snippet module) with `DashboardController`, `DashboardService`, and DTOs.
- **Rationale**:
  - Keeps the Snippet module focused on CRUD operations.
  - Dashboard is a read-only aggregation concern, not a snippet lifecycle concern.
  - Follows the project's module-per-feature architecture.
- **Alternatives considered**:
  - Adding to SnippetModule: rejected — would bloat the snippet module with unrelated concerns.

---

## Consolidated Decisions

| # | Decision | Source |
|---|----------|--------|
| 1 | Single GET endpoint returning all dashboard sections | Topic 1 |
| 2 | Parallel query execution via `Promise.all()` | Topic 2 |
| 3 | `repository.count()` + `QueryBuilder` + `repository.find()` per section | Topic 3 |
| 4 | Alphabetical tie-breaking for language/tag rankings | Topic 4 |
| 5 | Configurable limits via query params (defaults 10/10/5, max 25) | Topic 5 |
| 6 | New `DashboardModule` separate from SnippetModule | Topic 6 |
