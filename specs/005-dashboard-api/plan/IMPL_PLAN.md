# Implementation Plan: Dashboard API

**Feature**: 005-dashboard-api
**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19

---

## Technical Context

### Technology Stack

| Layer | Technology | Rationale |
|-------|------------|-----------|
| Framework | NestJS 11 | Project standard (Constitution) |
| Language | TypeScript | Project standard (Constitution) |
| Database | PostgreSQL | Project standard (Constitution) |
| ORM | TypeORM | Project standard (Constitution) |
| Validation | class-validator, class-transformer | Project standard (Constitution) |
| API Style | REST | Project standard (Constitution) |
| Auth | JWT (HTTP-only cookie) + global `JwtAuthGuard` | Project standard (Constitution) |
| Testing | Jest | Project standard (Constitution) |

### Architecture Pattern

Feature-first modular architecture. This feature introduces a **new `DashboardModule`** separate from the Snippet module:

- `DashboardModule` owns `DashboardController`, `DashboardService`, and all DTOs.
- `DashboardService` reads from the existing `Snippet` and `Tag` entities (read-only, no writes).
- The dashboard is a single `GET` endpoint returning aggregated summary data.
- No database schema changes — all data is derived from existing entities.

### Authentication

- Dashboard endpoint is protected by global `JwtAuthGuard`.
- `ownerId` is extracted from JWT via `@CurrentUser('id')` — never from client input.
- All queries are scoped to the authenticated user's `ownerId`.

### Open Unknowns (NEEDS CLARIFICATION)

None. All decision points were resolved during `/speckit.clarify` and recorded in the spec's Clarifications section:
- Performance target: under 500ms at p95 for up to 10,000 snippets.
- Observability: log dashboard access with userId and timestamp.

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MVP Scope First | ✅ PASS | Narrowly scoped to dashboard summary; no analytics, caching, or export |
| II. Specification Before Implementation | ✅ PASS | Spec + Clarifications approved; plan in progress |
| III. Feature-Oriented Modular Architecture | ✅ PASS | New `DashboardModule` with dedicated controller/service; business logic in service |
| IV. Security by Default | ✅ PASS | Endpoint requires JWT auth; all queries scoped by ownerId; no cross-user data |
| V. Data Integrity First | ✅ PASS | Read-only feature; no schema changes; existing indexes sufficient |
| VI. Quality Before Completion | ✅ PASS | Unit + integration tests + Swagger documentation included |
| VII. Portfolio-Quality Engineering | ✅ PASS | Parallel queries, deterministic tie-breaking, configurable limits, observability |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **Single-endpoint aggregation vs multiple endpoints** — one GET returns all sections; reduces round trips at portfolio scale.
2. **Query execution strategy** — parallel via `Promise.all()` for independent queries.
3. **Repository vs QueryBuilder for aggregation** — `count()` for counts, `QueryBuilder` for GROUP BY, `find()` for ordered selects.
4. **Tie-breaking in rankings** — alphabetical by name for deterministic ordering.
5. **Configurable limits** — optional query parameters with defaults and max bounds.
6. **Dashboard module placement** — new `DashboardModule` separate from SnippetModule.

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model

→ See `data-model.md`

### API Contracts

→ See `contracts/dashboard-api.md`

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Module Structure

```
src/
├── dashboard/
│   ├── dashboard.module.ts                 # NEW: registers controller + service
│   ├── dashboard.controller.ts             # NEW: GET /api/v1/dashboard
│   ├── dashboard.controller.spec.ts        # NEW: integration tests
│   ├── dashboard.service.ts                # NEW: aggregation logic
│   ├── dashboard.service.spec.ts           # NEW: unit tests
│   └── dto/
│       ├── dashboard-response.dto.ts       # NEW: top-level response shape
│       ├── dashboard-counts.dto.ts         # NEW: counts sub-object
│       ├── dashboard-language.dto.ts       # NEW: language entry
│       ├── dashboard-tag.dto.ts            # NEW: tag entry
│       ├── dashboard-activity.dto.ts       # NEW: recent activity entry
│       └── dashboard-query.dto.ts          # NEW: optional query params
└── app.module.ts                           # MODIFY: import DashboardModule
```

> The dashboard module is self-contained. The only cross-cutting change is importing `DashboardModule` in `AppModule`.

### Implementation Order

| Step | Task | Dependencies |
|------|------|--------------|
| 1 | Create DTOs (`dashboard-counts.dto.ts`, `dashboard-language.dto.ts`, `dashboard-tag.dto.ts`, `dashboard-activity.dto.ts`, `dashboard-response.dto.ts`, `dashboard-query.dto.ts`) | None |
| 2 | Create `DashboardService` with `getCounts`, `getLanguages`, `getTags`, `getRecentActivity` methods | Step 1 |
| 3 | Create `DashboardService` unit tests | Step 2 |
| 4 | Create `DashboardController` with `@Get()` handler | Step 1, 2 |
| 5 | Create `DashboardController` integration tests | Step 4 |
| 6 | Create `DashboardModule` and import in `AppModule` | Step 4 |
| 7 | Add Swagger decorators to controller | Step 4 |
| 8 | Add logging to service (access + errors) | Step 2 |
| 9 | Run lint + typecheck + tests | All |
| 10 | Verify Swagger at `/docs` | Step 7 |

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Endpoint shape | Single `GET /api/v1/dashboard` | Reduces round trips; all sections tightly coupled |
| Query strategy | Parallel `Promise.all()` | Independent queries; reduces latency to slowest query |
| Count implementation | `repository.count()` with `where` clauses | Simplest API for counting with conditions |
| Language/tag ranking | `QueryBuilder` with GROUP BY | Explicit control over aggregation, ordering, limiting |
| Recent activity | `repository.find()` with `order`/`take` | Cleanest API for ordered, limited selects |
| Tie-breaking | Alphabetical by name | Deterministic; easy to test; matches spec |
| Module placement | New `DashboardModule` | Keeps SnippetModule focused on CRUD |
| Configurable limits | Query params with defaults (10/10/5) and max (25) | Flexible for frontend; bounded for safety |

---

## Gates

### Pre-Implementation Gate

- [x] Specification approved
- [x] Clarifications resolved
- [x] Implementation plan approved
- [x] Data model reviewed
- [x] API contracts defined
- [x] Constitution check passed

### Post-Implementation Gate

- [ ] All acceptance criteria satisfied
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] No security vulnerabilities (owner scoping, no cross-user data)
- [ ] Swagger documentation updated
- [ ] Code review completed
