# Implementation Plan: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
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

- Thin controller (`SnippetController.findAll`) delegates to `FindSnippetService`
- `FindSnippetService` builds a TypeORM `QueryBuilder` for search + filters + sort + pagination
- `FindSnippetsQueryDto` carries and validates all query parameters
- Repository pattern via `@InjectRepository(Snippet)`
- No new entities; reuses `Snippet` and `Tag` (ManyToMany via `snippet_tags`)

### Authentication

- JWT Access Tokens in HTTP-only cookies
- `JwtAuthGuard` protects `GET /api/v1/snippets`
- `ownerId` injected from `@CurrentUser('id')`; never taken from query input

### Open Unknowns (NEEDS CLARIFICATION)

None. All ambiguities were resolved during `/speckit.clarify` (tag OR semantics, exact `IN` language match, comma-separated multi-value format) and recorded in the spec's Clarifications section.

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MVP Scope First | ✅ PASS | Directly supports PRD §15.3/§15.4 search & filters |
| II. Specification Before Implementation | ✅ PASS | Spec + Clarifications approved, plan in progress |
| III. Feature-Oriented Modular Architecture | ✅ PASS | Extends existing `snippet/` module, no new module |
| IV. Security by Default | ✅ PASS | Ownership enforced in service; all input validated; no cross-user leakage |
| V. Data Integrity First | ✅ PASS | Uses required FK (`ownerId`), indexes, explicit join; parameterized queries |
| VI. Quality Before Completion | ✅ PASS | Includes unit + integration tests and Swagger updates |
| VII. Portfolio-Quality Engineering | ✅ PASS | Readable QueryBuilder composition, documented design |

**Gate Status**: ALL PASS — proceeding to design phase.

---

## Phase 0: Research

### Research Topics

1. **TypeORM QueryBuilder for faceted search with ManyToMany join** — how to combine search across `title`/`description`/`language`/`tag.name`, apply OR-within / AND-across facets, and avoid join-inflated counts.
2. **Distinct count with joins** — correct `total` for pagination when a tag join multiplies rows.
3. **Case-insensitive matching in PostgreSQL via TypeORM** — `ILIKE` for partial text search vs `LOWER(...) IN (...)` for exact language match.
4. **Query parameter validation & transformation** — `class-validator`/`class-transformer` patterns for optional arrays, enums, booleans, and pagination bounds.
5. **SQL injection safety** — parameterized `QueryBuilder` conditions vs string concatenation.

### Research Output

→ See `research.md`

---

## Phase 1: Design & Contracts

### Data Model

→ See `data-model.md`

### API Contracts

→ See `contracts/snippet-search-api.md`

### Quickstart

→ See `quickstart.md`

---

## Phase 2: Implementation Plan

### Module Structure (extended)

```
src/snippet/
├── snippet.controller.ts              # extend findAll(@Query()) — already delegates
├── snippet.controller.spec.ts
├── dto/
│   ├── find-snippets-query.dto.ts     # EXTEND: search, language[], tags[], visibility, favoritesOnly
│   └── snippets-response.dto.ts        # unchanged (data + meta)
├── services/
│   ├── find-snippet.service.ts        # EXTEND: QueryBuilder search/filter/sort/paginate
│   └── find-snippet.service.spec.ts
├── entities/                          # unchanged (Snippet, Tag)
└── interfaces/snippets-response.interface.ts  # unchanged
```

> No new files beyond the two extended ones above; tests updated to cover new behavior.

### Implementation Order

| Step | Task | Dependencies |
|------|------|--------------|
| 1 | Extend `FindSnippetsQueryDto` with `search`, `language[]`, `tags[]`, `visibility`, `favoritesOnly` + `parseMulti` transform | None |
| 2 | Extend `FindSnippetService.findAll` with `QueryBuilder` (join tags, ownership, search tokens, facets, sort, pagination) | Step 1 |
| 3 | Ensure distinct count for `total` (avoid tag-join inflation) | Step 2 |
| 4 | Update `SnippetController.findAll` Swagger `@ApiQuery` / `@ApiResponse` docs | Steps 1–2 |
| 5 | Write/extend `find-snippet.service.spec.ts` (unit, repo mocked) | Step 2 |
| 6 | Write/extend `snippet.controller.spec.ts` (integration-style validation + 401) | Steps 1–4 |
| 7 | Add an integration test (test DB or mocked repo) covering combined search+filters+sort+pagination | Steps 2–6 |
| 8 | Run lint + typecheck + tests | All |

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Search matching | `ILIKE` partial, case-insensitive, tokenized AND across 4 fields | PRD §15.3 "partial matching"; token AND narrows like typical search |
| Tag facet | OR within facet (≥1 tag) | Clarified; standard faceted-search UX |
| Language filter | Exact, case-insensitive `LOWER(language) IN (...)` | Clarified; predictable, index-friendly, no substring surprises |
| Multi-value format | Comma-separated canonical, also accept repeated | Clarified; simplest for `fetch`/Swagger |
| Facet combination | OR within a facet, AND across facets | Standard multi-select filter semantics |
| Count accuracy | Distinct snippet-id count | Tag join otherwise inflates row count |
| Query safety | Parameterized `QueryBuilder` only | Prevents SQL injection (Constitution IV) |
| No-results | HTTP 200 + empty `data`, `total:0` | AGENTS.md: never 404 on empty collection |
| Unsupported sort/visibility | HTTP 400 with structured `errors` | Consistent validation (Constitution IV) |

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
