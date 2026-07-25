# Implementation Plan: Snippet Pagination

**Feature**: 003-snippet-pagination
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
| Testing | Jest | Project standard (Constitution) |

### Architecture Pattern

Feature-first modular architecture. This feature **extends** the existing `snippet/` module in place (no new module):

- Thin controller (`SnippetController.findAll`) already delegates to `FindSnippetService`
- `FindSnippetService.findAll` builds the pagination `meta` (this feature's core change)
- `PaginationMetaDto` (shared, in `src/common/dto`) gains next/previous availability flags
- `FindSnippetsQueryDto` already defines `page` / `limit` and is kept as-is
- No new entities; reuses `Snippet` and `Tag` (ManyToMany via `snippet_tags`)
- Composes transparently with search/filter/sort owned by `002-snippet-search-query-engine`

### Authentication

- JWT Access Tokens in HTTP-only cookies
- `JwtAuthGuard` protects `GET /api/v1/snippets`
- `ownerId` injected from `@CurrentUser('id')`; never taken from query input

### Open Unknowns (NEEDS CLARIFICATION)

None. The two decision points (next/prev representation as boolean flags; default `limit` pinned to the live value `20` for compatibility) were resolved during `/speckit.clarify` / `/speckit.specify` and recorded in the spec's Clarifications section.

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MVP Scope First | ✅ PASS | Narrowly scoped to pagination; no scope creep, no new infra |
| II. Specification Before Implementation | ✅ PASS | Spec + Clarifications approved, plan in progress |
| III. Feature-Oriented Modular Architecture | ✅ PASS | Extends existing `snippet/` module and shared `PaginationMetaDto`; no new module |
| IV. Security by Default | ✅ PASS | Ownership enforced in service; all paging input validated; no cross-user leakage |
| V. Data Integrity First | ✅ PASS | `total` is a distinct snippet count; repository queries parameterized |
| VI. Quality Before Completion | ✅ PASS | Includes unit + integration tests and Swagger updates |
| VII. Portfolio-Quality Engineering | ✅ PASS | Additive, backward-compatible DTO change; documented design |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **TypeORM `findAndCount` / `QueryBuilder` pagination semantics** — `skip`/`take` offset math and how `total` is computed for the `meta` block.
2. **Distinct count correctness with tag joins** — ensuring `total` is not inflated when the search feature (`002`) introduces a `leftJoin('snippet.tags')` for filtering.
3. **class-validator bounds for paging** — `@IsInt()` + `@Min(1)` + `@Max(100)` behavior, including `Number()` coercion of query-string strings and rejection of `NaN` / fractional values.
4. **Pagination metadata contract stability** — how to add `hasNextPage` / `hasPreviousPage` to the shared `PaginationMetaDto` without breaking existing consumers.
5. **Out-of-range page handling** — repository behavior when `skip` exceeds the result set and how `meta` should still be accurate.

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model

→ See `data-model.md`

### API Contracts

→ See `contracts/snippet-pagination-api.md`

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Module Structure (extended)

```
src/
├── common/dto/
│   └── pagination-meta.dto.ts         # EXTEND: add hasNextPage, hasPreviousPage
└── snippet/
    ├── snippet.controller.ts          # unchanged (already delegates)
    ├── snippet.controller.spec.ts     # EXTEND: pagination edge cases
    ├── dto/
    │   ├── find-snippets-query.dto.ts # unchanged (page/limit already defined)
    │   └── snippets-response.dto.ts   # unchanged (embeds PaginationMetaDto)
    ├── services/
    │   ├── find-snippet.service.ts    # EXTEND: derive hasNextPage/hasPreviousPage
    │   └── find-snippet.service.spec.ts
    ├── interfaces/
    │   └── snippets-response.interface.ts  # EXTEND: add flag fields for type parity
    └── entities/                      # unchanged (Snippet, Tag)
```

> No new files beyond the two extended ones above; tests updated to cover new behavior.

### Implementation Order

| Step | Task | Dependencies |
|------|------|--------------|
| 1 | Extend `PaginationMetaDto` with `hasNextPage` / `hasPreviousPage` (+ `@ApiProperty`) | None |
| 2 | Update `SnippetsResponse` interface to include the two new fields for type parity | Step 1 |
| 3 | Update `FindSnippetService.findAll` `meta` assembly to compute `totalPages`, `hasNextPage`, `hasPreviousPage` | Step 2 |
| 4 | Confirm `FindSnippetsQueryDto` `page`/`limit` validation unchanged (covered by existing spec/code) | None |
| 5 | Update `snippet.controller.spec.ts` for pagination meta + out-of-range/empty cases | Step 3 |
| 6 | Update `find-snippet.service.spec.ts` for `meta` derivation (repo mocked) | Step 3 |
| 7 | Run lint + typecheck + tests | All |
| 8 | Verify Swagger at `/docs` exposes the extended `meta` shape on `GET /api/v1/snippets` | Step 3 |

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Next/prev representation | Two booleans `hasNextPage`, `hasPreviousPage` | Stable, frontend-friendly; no nullable page numbers or generated URLs |
| Default `limit` | `20` (preserves live endpoint) | Explicit requirement "keep compatibility with existing endpoint"; `AGENTS.md` doc drift flagged separately |
| `limit` bounds | `1–100` (`@Min(1) @Max(100)`) | Matches AGENTS.md max and existing DTO |
| `totalPages` | `total === 0 ? 0 : Math.ceil(total / limit)` | Avoids `Math.ceil(0/limit) = 0` naturally; explicit zero guard for clarity |
| `hasNextPage` | `page < totalPages` | Deterministic, derivable from other fields |
| `hasPreviousPage` | `page > 1` | Deterministic, derivable from other fields |
| Out-of-range `page` | HTTP 200, empty `data`, accurate `meta` | Never 400 / 404; predictable for frontend |
| Empty result | HTTP 200, `data: []`, `total: 0`, `totalPages: 0`, both flags `false` | AGENTS.md: never 404 on empty collection |
| Invalid paging | HTTP 400 via global `ValidationPipe` before any query | Consistent validation (Constitution IV) |
| `total` accuracy | Distinct snippet count (resilient to tag-join inflation) | Faithful page math when `002` search is active |

---

## Gates

### Pre-Implementation Gate

- [ ] Specification approved
- [ ] Clarifications resolved
- [ ] Implementation plan approved
- [ ] Data model reviewed
- [ ] API contracts defined
- [ ] Constitution check passed

### Post-Implementation Gate

- [ ] All acceptance criteria satisfied
- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] No security vulnerabilities (ownership enforced, parameterized queries)
- [ ] Swagger documentation updated
- [ ] Code review completed
