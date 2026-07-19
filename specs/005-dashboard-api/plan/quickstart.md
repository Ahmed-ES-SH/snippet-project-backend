# Quickstart: Dashboard API

**Feature**: 005-dashboard-api
**Created**: 2026-07-19

> Practical, ordered steps to implement the feature, mirroring `IMPL_PLAN.md` Phase 2. Run lint/typecheck/tests after each milestone.

---

## Milestone A — DTOs

1. **`src/dashboard/dto/dashboard-counts.dto.ts`**: Create `DashboardCountsDto` with fields `total`, `public`, `private`, `favorite` (all `number`, decorated with `@ApiProperty`).
2. **`src/dashboard/dto/dashboard-language.dto.ts`**: Create `DashboardLanguageDto` with fields `name` (string) and `count` (number).
3. **`src/dashboard/dto/dashboard-tag.dto.ts`**: Create `DashboardTagDto` with fields `name` (string) and `count` (number).
4. **`src/dashboard/dto/dashboard-activity.dto.ts`**: Create `DashboardActivityDto` with fields `id`, `title`, `language`, `visibility`, `favorite`, `updatedAt`, `createdAt`.
5. **`src/dashboard/dto/dashboard-response.dto.ts`**: Create `DashboardResponseDto` composing all four DTOs.
6. **`src/dashboard/dto/dashboard-query.dto.ts`**: Create `DashboardQueryDto` with optional `languagesLimit`, `tagsLimit`, `activityLimit` (validated with `ParseIntPipe`, defaults, and max 25).

## Milestone B — Service

7. **`src/dashboard/dashboard.service.ts`**: Create `DashboardService` with:
   - Constructor injection: `@InjectRepository(Snippet) snippetRepo: Repository<Snippet>`.
   - `getDashboard(userId: string, query: DashboardQueryDto): Promise<DashboardResponseDto>` method.
   - Four private methods: `getCounts`, `getLanguages`, `getTags`, `getRecentActivity`.
   - All queries scoped by `ownerId = userId`.
   - Parallel execution via `Promise.all()`.
8. **`src/dashboard/dashboard.service.spec.ts`**: Unit tests:
   - Returns correct counts for user with multiple snippets.
   - Returns zero counts for user with no snippets.
   - Returns languages ordered by count desc, then name asc.
   - Returns tags ordered by count desc, then name asc.
   - Returns recent activity ordered by updatedAt desc, then createdAt desc.
   - Respects configurable limits.
   - Excludes null languages.
   - All queries scoped by ownerId.

## Milestone C — Controller

9. **`src/dashboard/dashboard.controller.ts`**: Create `DashboardController`:
   - `@Controller('dashboard')` with `@ApiTags('Dashboard')`.
   - `@Get()` handler returning `DashboardResponseDto`.
   - Extract `userId` from `@CurrentUser('id')`.
   - Pass query params to service.
10. **`src/dashboard/dashboard.controller.spec.ts`**: Integration tests:
    - Returns 200 with all fields for authenticated user.
    - Returns 401 for unauthenticated request.
    - Returns 200 with zero counts and empty arrays for user with no snippets.
    - Response shape matches `DashboardResponseDto`.
    - Dashboard access is logged with userId and timestamp.

## Milestone D — Module

11. **`src/dashboard/dashboard.module.ts`**: Create `DashboardModule`:
    - Import `TypeOrmModule.forFeature([Snippet])`.
    - Register `DashboardController` and `DashboardService`.
12. **`src/app.module.ts`**: Import `DashboardModule` in `AppModule`.

## Milestone E — Swagger & Logging

13. Add Swagger decorators to `DashboardController`: `@ApiResponse` for 200, 401, 500.
14. Add logging to `DashboardService`: log dashboard access with userId and timestamp; log errors with details.

## Milestone F — Verify

15. `pnpm lint && pnpm typecheck && pnpm test`.
16. Open Swagger at `/docs`: confirm `GET /api/v1/dashboard` appears with correct response schema.
17. Manual: authenticate → call dashboard → verify response shape and data accuracy.

---

## Acceptance Criteria Map

| Spec Requirement | Where Verified |
|------------------|----------------|
| Snippet counts (total, public, private, favorite) | Milestone B / tests |
| Most-used languages with tie-breaking | Milestone B / tests |
| Most-used tags with tie-breaking | Milestone B / tests |
| Recent activity ordered by updatedAt | Milestone B / tests |
| Empty state (zero snippets) | Milestone B + C / tests |
| Authentication required | Milestone C / tests |
| Consistent response shape | Milestone A + C / tests |
| Configurable limits | Milestone B / tests |
| Performance under 500ms p95 | Manual verification |
| Observability (logging) | Milestone E |
