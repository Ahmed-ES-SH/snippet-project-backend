# Tasks: Dashboard API

**Feature**: 005-dashboard-api
**Plan**: specs/005-dashboard-api/plan/IMPL_PLAN.md
**Spec**: specs/005-dashboard-api/spec.md
**Status**: Draft
**Created**: 2026-07-19

---

## Context

This feature adds a read-only dashboard endpoint that returns aggregated summary data for the authenticated user's snippets. The dashboard provides snippet counts (total, public, private, favorite), most-used languages, most-used tags, and recent activity — all computed from existing Snippet and Tag entities with no separate analytics pipeline.

Tests are included because the spec's **Tests** section explicitly enumerates required unit and integration coverage.

**Tech**: NestJS 11, TypeScript, TypeORM, PostgreSQL, class-validator, class-transformer, Jest. Global `JwtAuthGuard`; `@CurrentUser('id')` for user scoping.

---

## Phase 1: Setup

- [ ] T001 Confirm the project builds cleanly: `pnpm lint && pnpm typecheck` — ensure no existing issues before starting
- [ ] T002 [P] Verify `Snippet` entity exists at `src/snippet/entities/snippet.entity.ts` with `ownerId`, `language`, `visibility`, `favorite`, `tags`, `createdAt`, `updatedAt` fields

---

## Phase 2: DTOs (Milestone A)

**Purpose**: Define all response shapes before service implementation.

- [ ] T003 Create `src/dashboard/dto/dashboard-counts.dto.ts` — `DashboardCountsDto` with fields `total`, `public`, `private`, `favorite` (all `number`, `@ApiProperty`)
- [ ] T004 [P] Create `src/dashboard/dto/dashboard-language.dto.ts` — `DashboardLanguageDto` with fields `name` (string) and `count` (number)
- [ ] T005 [P] Create `src/dashboard/dto/dashboard-tag.dto.ts` — `DashboardTagDto` with fields `name` (string) and `count` (number)
- [ ] T006 [P] Create `src/dashboard/dto/dashboard-activity.dto.ts` — `DashboardActivityDto` with fields `id`, `title`, `language`, `visibility`, `favorite`, `updatedAt`, `createdAt`
- [ ] T007 Create `src/dashboard/dto/dashboard-response.dto.ts` — `DashboardResponseDto` composing `counts`, `languages`, `tags`, `recentActivity`
- [ ] T008 [P] Create `src/dashboard/dto/dashboard-query.dto.ts` — `DashboardQueryDto` with optional `languagesLimit`, `tagsLimit`, `activityLimit` (validated with `ParseIntPipe`, defaults 10/10/5, max 25)

**Independent test criteria (Phase 2)**: `pnpm typecheck` passes; DTOs compile without errors.

---

## Phase 3: Service (Milestone B)

**Purpose**: Core aggregation logic with parallel queries.

- [ ] T009 Create `src/dashboard/dashboard.service.ts` — `DashboardService` with `@InjectRepository(Snippet)` and `getDashboard(userId, query)` method that calls four private methods in parallel via `Promise.all()`
- [ ] T010 Implement `getCounts(userId)` — four `repository.count()` calls scoped by `ownerId` for total, public, private, favorite
- [ ] T011 Implement `getLanguages(userId, limit)` — QueryBuilder with `GROUP BY language`, `COUNT(*)`, `ORDER BY count DESC, name ASC`, `LIMIT :limit`, filtering out null languages
- [ ] T012 Implement `getTags(userId, limit)` — QueryBuilder joining `snippet_tags` and `tags`, `GROUP BY tag.name`, `COUNT(*)`, `ORDER BY count DESC, name ASC`, `LIMIT :limit`
- [ ] T013 Implement `getRecentActivity(userId, limit)` — `repository.find()` with `order: { updatedAt: 'DESC', createdAt: 'DESC' }`, `take: limit`, selecting only summary fields
- [ ] T014 Create `src/dashboard/dashboard.service.spec.ts` — unit tests:
  - Returns correct counts for user with 5 public, 3 private, 2 favorite snippets
  - Returns zero counts for user with no snippets
  - Returns languages ordered by count desc, then name asc for ties
  - Returns tags ordered by count desc, then name asc for ties
  - Returns recent activity ordered by updatedAt desc, then createdAt desc
  - Respects configurable limits for languages, tags, and activity
  - Excludes null languages from the languages array
  - All queries are scoped by ownerId

**Independent test criteria (Phase 3)**: `dashboard.service.spec.ts` passes; `pnpm typecheck` passes.

---

## Phase 4: Controller (Milestone C)

**Purpose**: Expose the dashboard endpoint with authentication.

- [ ] T015 Create `src/dashboard/dashboard.controller.ts` — `@Controller('dashboard')` with `@ApiTags('Dashboard')`, `@Get()` handler returning `DashboardResponseDto`, extracting `userId` from `@CurrentUser('id')`
- [ ] T016 Create `src/dashboard/dashboard.controller.spec.ts` — integration tests:
  - Returns 200 with all fields for authenticated user
  - Returns 401 for unauthenticated request
  - Returns 200 with zero counts and empty arrays for user with no snippets
  - Response shape matches `DashboardResponseDto`

**Independent test criteria (Phase 4)**: `dashboard.controller.spec.ts` passes; `pnpm typecheck` passes.

---

## Phase 5: Module (Milestone D)

**Purpose**: Wire up the module and register in AppModule.

- [ ] T017 Create `src/dashboard/dashboard.module.ts` — `DashboardModule` importing `TypeOrmModule.forFeature([Snippet])`, registering `DashboardController` and `DashboardService`
- [ ] T018 Modify `src/app.module.ts` — import and add `DashboardModule` to `AppModule` imports

**Independent test criteria (Phase 5)**: `pnpm typecheck` passes; application boots without errors.

---

## Phase 6: Swagger & Logging (Milestone E)

**Purpose**: API documentation and observability.

- [ ] T019 Add Swagger decorators to `DashboardController` — `@ApiResponse` for 200 (DashboardResponseDto), 401, 500
- [ ] T020 Add logging to `DashboardService` — log dashboard access with userId and timestamp; log errors with details (no sensitive data)

---

## Phase 7: Polish & Verification (Milestone F)

- [ ] T021 Run full quality gate: `pnpm lint && pnpm typecheck && pnpm test`
- [ ] T022 Verify Swagger at `/api/v1/docs` — confirm `GET /api/v1/dashboard` appears with correct response schema
- [ ] T023 Manual smoke test: authenticate → call dashboard → verify response shape and data accuracy

---

## Dependencies & Completion Order

```
Setup → DTOs → Service → Controller → Module → Swagger/Logging → Polish
```

- **Phase 1 (Setup)** must complete first.
- **Phase 2 (DTOs)** depends on Phase 1.
- **Phase 3 (Service)** depends on Phase 2.
- **Phase 4 (Controller)** depends on Phases 2 and 3.
- **Phase 5 (Module)** depends on Phase 4.
- **Phase 6 (Swagger/Logging)** depends on Phase 4.
- **Phase 7 (Polish)** depends on all phases.

---

## Parallel Execution Opportunities

- **Phase 2**: T004, T005, T006 can run in parallel (independent DTOs)
- **Phase 3**: T010, T011, T012, T013 can run in parallel (independent query methods)
- **Phase 6**: T019 and T020 can run in parallel (Swagger and logging are independent)

---

## Implementation Strategy

- **MVP scope**: Phase 1 + Phase 2 + Phase 3 + Phase 4 + Phase 5 delivers the core dashboard endpoint. This is independently demoable.
- **Increment 2**: Phase 6 adds observability (logging) and Swagger documentation.
- **Increment 3**: Phase 7 finalizes quality gate and manual verification.
