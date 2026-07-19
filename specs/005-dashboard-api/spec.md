# Dashboard API Specification

**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Feature Directory**: specs/005-dashboard-api

---

## Overview

This feature defines a **read-only dashboard endpoint** that returns aggregated summary data for the authenticated user's snippets. The dashboard provides a quick snapshot of snippet usage — counts, language distribution, tag distribution, and recent activity — computed directly from existing Snippet and Tag entities with no separate analytics pipeline.

The dashboard is intentionally focused on useful summary data, not full analytics. It gives users a bird's-eye view of their snippet library without requiring them to browse through paginated lists or manually count records.

All data is scoped to the authenticated user's own snippets only. The endpoint is a single `GET` request that returns a pre-shaped response with all dashboard sections in one call.

---

## User Scenarios & Testing

### Primary User Scenario

1. Authenticated user opens the Dashboard.
2. The backend returns a single response containing snippet counts, language distribution, tag distribution, and recent activity.
3. The frontend renders summary cards (total count, public/private split, favorite count), top languages, top tags, and a recent activity feed.

### Alternate Scenarios

- **Brand-new user with zero snippets**: User has no snippets yet → the dashboard returns all counts at zero, empty arrays for languages/tags, and empty array for recent activity. No error.
- **User with only private snippets**: All counts are zero for public; private count equals total.
- **User with only public snippets**: Private count is zero; public count equals total.
- **User with no tags on any snippets**: Tags array is empty.
- **User with no language set on any snippets**: Languages array is empty.
- **Tie in most-used languages**: Multiple languages with the same count → return all tied languages, ordered alphabetically.
- **Tie in most-used tags**: Multiple tags with the same count → return all tied tags, ordered alphabetically.
- **User with many snippets (portfolio-scale)**: Performance remains fast; response returns within acceptable time for up to 10,000 snippets per user.

### Testing Scenarios

- Verify authenticated user receives a 200 with all expected fields.
- Verify unauthenticated request returns 401.
- Verify user with zero snippets receives counts at zero and empty arrays.
- Verify total count equals public + private.
- Verify favorite count is a subset of total.
- Verify languages are ordered by usage (descending), then alphabetically for ties.
- Verify tags are ordered by usage (descending), then alphabetically for ties.
- Verify recent activity returns snippets sorted by most recently updated, then most recently created.
- Verify recent activity respects a configurable limit (default 5).
- Verify dashboard data is scoped to the authenticated user only.
- Verify response shape matches the defined DTO.

---

## Functional Requirements

### Requirement 1: Snippet Counts

**Description**: The dashboard returns the total number of snippets, broken down by visibility (public vs. private) and favorite status.
**Priority**: Must

#### Acceptance Criteria

- [ ] `totalCount` is the total number of snippets owned by the authenticated user.
- [ ] `publicCount` is the number of snippets with `visibility = 'public'`.
- [ ] `privateCount` is the number of snippets with `visibility = 'private'`.
- [ ] `favoriteCount` is the number of snippets with `favorite = true`.
- [ ] `totalCount = publicCount + privateCount` always holds.
- [ ] `favoriteCount <= totalCount` always holds.
- [ ] All counts are zero for a user with no snippets (no errors, no 404).
- [ ] Counts are scoped to the authenticated user's snippets only.

### Requirement 2: Most-Used Languages

**Description**: The dashboard returns the user's most-used programming languages, ranked by snippet count.
**Priority**: Must

#### Acceptance Criteria

- [ ] `languages` is an array of objects, each containing `name` (string) and `count` (number).
- [ ] Languages are ordered by `count` descending.
- [ ] Languages with `null` language are excluded from the list.
- [ ] When multiple languages share the same count, they are ordered alphabetically by name.
- [ ] Default limit is 10 languages (configurable via query parameter, max 25).
- [ ] Empty array is returned when no snippets have a language set.

### Requirement 3: Most-Used Tags

**Description**: The dashboard returns the user's most-used tags, ranked by snippet count.
**Priority**: Must

#### Acceptance Criteria

- [ ] `tags` is an array of objects, each containing `name` (string) and `count` (number).
- [ ] Tags are ordered by `count` descending.
- [ ] When multiple tags share the same count, they are ordered alphabetically by name.
- [ ] Default limit is 10 tags (configurable via query parameter, max 25).
- [ ] Empty array is returned when no snippets have tags.

### Requirement 4: Recent Activity

**Description**: The dashboard returns a list of the user's most recently active snippets (by update or creation time).
**Priority**: Must

#### Acceptance Criteria

- [ ] `recentActivity` is an array of snippet objects with: `id`, `title`, `language`, `visibility`, `favorite`, `updatedAt`, `createdAt`.
- [ ] Snippets are ordered by `updatedAt` descending, then by `createdAt` descending for ties.
- [ ] Default limit is 5 snippets (configurable via query parameter, max 25).
- [ ] Empty array is returned when the user has no snippets.
- [ ] The response does not include full snippet content (no `sourceCode`, no `description`, no `tags`).

### Requirement 5: Response Shape

**Description**: The dashboard returns a single, consistent response object with all sections.
**Priority**: Must

#### Acceptance Criteria

- [ ] Response body follows the `DashboardResponseDto` shape (defined in Key Entities).
- [ ] All fields are present on every response, including empty data.
- [ ] Counts are always numbers (never null, never undefined).
- [ ] Arrays are always arrays (never null, never undefined; may be empty).
- [ ] Response shape is stable and documented in Swagger.

### Requirement 6: Empty Data Behavior

**Description**: The dashboard handles brand-new users and empty datasets gracefully.
**Priority**: Must

#### Acceptance Criteria

- [ ] User with zero snippets receives HTTP 200 with all counts at zero.
- [ ] User with zero snippets receives empty arrays for `languages`, `tags`, and `recentActivity`.
- [ ] No 404 is ever returned for empty data (the dashboard always succeeds for authenticated users).
- [ ] No special error messages for empty data.

### Requirement 7: Error Handling

**Description**: The system communicates errors using structured responses consistent with the existing API.
**Priority**: Must

#### Acceptance Criteria

- [ ] Unauthenticated request returns HTTP 401 with standard error body.
- [ ] Server errors return HTTP 500 with generic message (no internal details).
- [ ] No validation errors are possible (the endpoint has no required query parameters).

### Requirement 8: Observability

**Description**: The system logs dashboard access for operational visibility.
**Priority**: Should

#### Acceptance Criteria

- [ ] Dashboard access is logged with the authenticated user's identifier and timestamp.
- [ ] Error conditions during dashboard computation are logged with error details and context.
- [ ] Sensitive data (snippet content, token values) is never included in logs.

---

## Success Criteria

- Authenticated users see an accurate, up-to-date snapshot of their snippet library in a single API call.
- Dashboard data is scoped to the authenticated user only — no cross-user data leakage.
- Dashboard response completes in under 500ms at the 95th percentile for users with up to 10,000 snippets.
- Brand-new users with zero snippets receive a valid, empty dashboard without errors.
- The response shape is stable, documented in Swagger, and frontend-friendly.
- Ties in language/tag rankings are resolved deterministically (alphabetically).

---

## Key Entities

### Dashboard Response

```json
{
  "counts": {
    "total": 42,
    "public": 15,
    "private": 27,
    "favorite": 8
  },
  "languages": [
    { "name": "typescript", "count": 20 },
    { "name": "python", "count": 12 },
    { "name": "rust", "count": 5 }
  ],
  "tags": [
    { "name": "react", "count": 10 },
    { "name": "api", "count": 7 },
    { "name": "backend", "count": 5 }
  ],
  "recentActivity": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "React Hook Example",
      "language": "typescript",
      "visibility": "public",
      "favorite": true,
      "updatedAt": "2026-07-19T10:30:00.000Z",
      "createdAt": "2026-07-18T14:00:00.000Z"
    }
  ]
}
```

### Snippet Counts

- `totalCount` (number) — total snippets owned by the user
- `publicCount` (number) — snippets with `visibility = 'public'`
- `privateCount` (number) — snippets with `visibility = 'private'`
- `favoriteCount` (number) — snippets with `favorite = true`

### Language Distribution

- `name` (string) — programming language name
- `count` (number) — number of snippets using this language
- Ordered by `count` descending, then `name` ascending for ties

### Tag Distribution

- `name` (string) — tag name
- `count` (number) — number of snippets using this tag
- Ordered by `count` descending, then `name` ascending for ties

### Recent Activity Item

- `id` (string/uuid) — snippet identifier
- `title` (string) — snippet title
- `language` (string|null) — programming language
- `visibility` (string) — 'public' or 'private'
- `favorite` (boolean) — favorite status
- `updatedAt` (string/ISO 8601) — last update timestamp
- `createdAt` (string/ISO 8601) — creation timestamp

---

## Technical Design

> These sections translate the requirements into direct development guidance. This is the only section with implementation detail, included at the request of the spec author.

### Module & Controller

The dashboard endpoint lives in a new `DashboardModule` (not inside the Snippet module) to keep the Snippet module focused on CRUD. The controller exposes a single `GET /api/v1/dashboard` endpoint.

```ts
@Controller('dashboard')
@ApiTags('Dashboard')
@ApiCookieAuth()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Get dashboard summary' })
  @ApiResponse({ status: 200, description: 'Dashboard data.', type: DashboardResponseDto })
  @ApiResponse({ status: 401, description: 'Not authenticated.' })
  getDashboard(@CurrentUser('id') userId: string): Promise<DashboardResponseDto> {
    return this.dashboardService.getDashboard(userId);
  }
}
```

### DTO Shape — `DashboardResponseDto`

```ts
export class DashboardCountsDto {
  total: number;
  public: number;
  private: number;
  favorite: number;
}

export class DashboardLanguageDto {
  name: string;
  count: number;
}

export class DashboardTagDto {
  name: string;
  count: number;
}

export class DashboardActivityDto {
  id: string;
  title: string;
  language: string | null;
  visibility: string;
  favorite: boolean;
  updatedAt: Date;
  createdAt: Date;
}

export class DashboardResponseDto {
  counts: DashboardCountsDto;
  languages: DashboardLanguageDto[];
  tags: DashboardTagDto[];
  recentActivity: DashboardActivityDto[];
}
```

### Service Behavior — `DashboardService`

The service executes four independent queries against the Snippet repository, all scoped by `ownerId`:

1. **Counts**: Use `repository.count()` with `where` clauses for total, public, private, and favorite.
2. **Languages**: Use `QueryBuilder` with `GROUP BY language`, `COUNT(*)`, `ORDER BY count DESC, name ASC`, `LIMIT N`. Filter out `NULL` languages.
3. **Tags**: Use `QueryBuilder` joining `snippet_tags` and `tags`, `GROUP BY tag.name`, `COUNT(*)`, `ORDER BY count DESC, name ASC`, `LIMIT N`.
4. **Recent Activity**: Use `repository.find()` with `order: { updatedAt: 'DESC', createdAt: 'DESC' }`, `take: N`, selecting only the needed fields.

All four queries are independent and could be executed in parallel via `Promise.all()` for optimal performance.

```ts
async getDashboard(userId: string): Promise<DashboardResponseDto> {
  const [counts, languages, tags, recentActivity] = await Promise.all([
    this.getCounts(userId),
    this.getLanguages(userId, 10),
    this.getTags(userId, 10),
    this.getRecentActivity(userId, 5),
  ]);

  return { counts, languages, tags, recentActivity };
}
```

### Repository / Query Logic

**Counts query** — four separate `count()` calls, each with a different `where`:

```ts
private async getCounts(userId: string): Promise<DashboardCountsDto> {
  const [total, publicCount, privateCount, favorite] = await Promise.all([
    this.snippetRepo.count({ where: { ownerId: userId } }),
    this.snippetRepo.count({ where: { ownerId: userId, visibility: SnippetVisibilityEnum.PUBLIC } }),
    this.snippetRepo.count({ where: { ownerId: userId, visibility: SnippetVisibilityEnum.PRIVATE } }),
    this.snippetRepo.count({ where: { ownerId: userId, favorite: true } }),
  ]);

  return { total, public: publicCount, private: privateCount, favorite };
}
```

**Languages query** — QueryBuilder with GROUP BY:

```ts
private async getLanguages(userId: string, limit: number): Promise<DashboardLanguageDto[]> {
  return this.snippetRepo
    .createQueryBuilder('snippet')
    .select('snippet.language', 'name')
    .addSelect('COUNT(*)', 'count')
    .where('snippet.ownerId = :userId', { userId })
    .andWhere('snippet.language IS NOT NULL')
    .groupBy('snippet.language')
    .orderBy('count', 'DESC')
    .addOrderBy('name', 'ASC')
    .limit(limit)
    .getRawMany();
}
```

**Tags query** — QueryBuilder joining snippet_tags and tags:

```ts
private async getTags(userId: string, limit: number): Promise<DashboardTagDto[]> {
  return this.snippetRepo
    .createQueryBuilder('snippet')
    .innerJoin('snippet.tags', 'tag')
    .select('tag.name', 'name')
    .addSelect('COUNT(*)', 'count')
    .where('snippet.ownerId = :userId', { userId })
    .groupBy('tag.name')
    .orderBy('count', 'DESC')
    .addOrderBy('name', 'ASC')
    .limit(limit)
    .getRawMany();
}
```

**Recent activity query** — find with ordered selection:

```ts
private async getRecentActivity(userId: string, limit: number): Promise<DashboardActivityDto[]> {
  return this.snippetRepo.find({
    where: { ownerId: userId },
    order: { updatedAt: 'DESC', createdAt: 'DESC' },
    take: limit,
    select: ['id', 'title', 'language', 'visibility', 'favorite', 'updatedAt', 'createdAt'],
  });
}
```

### Query Performance Notes

- The `ownerId` column has an index (`IDX_snippet_owner`) — all queries benefit from this index.
- Counts use `repository.count()` which is a simple `SELECT COUNT(*)` with a WHERE clause — very efficient even at scale.
- Languages and tags use `GROUP BY` with `COUNT(*)` — efficient with the `ownerId` index.
- Recent activity uses `ORDER BY updatedAt DESC` — benefits from a composite index on `(ownerId, updatedAt)` if performance becomes a concern at scale (not required for portfolio-grade data).
- All four query groups are independent and executed in parallel via `Promise.all()`.

### Error Responses

Consistent with `specs/001-snippet-management` Requirement 6:

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

- Unauthenticated → 401.
- Server error → 500 with generic message.
- No validation errors possible (no required query parameters).

### Edge Cases

- **Empty data**: All counts are zero; arrays are empty. No 404.
- **All snippets are private**: `public = 0`, `private = totalCount`.
- **All snippets are public**: `private = 0`, `public = totalCount`.
- **No languages set**: `languages = []`.
- **No tags on any snippet**: `tags = []`.
- **Tie in languages**: Same count → alphabetical order by name.
- **Tie in tags**: Same count → alphabetical order by name.
- **Single snippet**: Counts reflect 1; languages/tags arrays have at most 1 entry; recent activity has 1 entry.
- **Very large dataset (10,000+ snippets)**: Counts remain fast (simple COUNT queries); GROUP BY queries are bounded by `LIMIT N` (default 10, max 25).

### Test Cases

**Unit — `DashboardService` (repository mocked)**
- Returns correct counts for a user with 5 public, 3 private, 2 favorite snippets.
- Returns zero counts for user with no snippets.
- Returns languages ordered by count descending, alphabetically for ties.
- Returns tags ordered by count descending, alphabetically for ties.
- Returns recent activity ordered by updatedAt DESC, then createdAt DESC.
- Respects configurable limits for languages, tags, and recent activity.
- Excludes null languages from the languages array.
- All queries are scoped by ownerId.

**Integration — `GET /api/v1/dashboard`**
- Returns 200 with all fields for authenticated user.
- Returns 401 for unauthenticated request.
- Returns 200 with zero counts and empty arrays for user with no snippets.
- Returns correct counts matching actual snippet data.
- Returns languages and tags matching actual snippet data.
- Returns recent activity matching actual snippet data.
- Response shape matches DashboardResponseDto.
- Dashboard access is logged with userId and timestamp.

---

## Assumptions

- Users are already authenticated; `ownerId` comes from the JWT via `@CurrentUser('id')`.
- The dashboard is read-only — no mutations, no writes, no state changes.
- No separate analytics pipeline is needed — all data is computed from existing Snippet and Tag entities.
- Portfolio-scale data means up to 10,000 snippets per user — no distributed caching or pre-computation needed.
- The dashboard endpoint is unauthenticated-accessible (no `@Public()` needed) — it requires JWT auth like all other user-scoped endpoints.
- Query parameter limits (languages, tags, recent activity) are optional and have sensible defaults (10, 10, 5).
- Language names are stored as-is (case-sensitive); the GROUP BY will group by exact match.
- Tag names are normalized (lowercase, trimmed) by the existing ResolveTagsService.

---

## Clarifications

### Session 2026-07-19

- Q: Should we define an explicit performance target for dashboard response time? → A: Under 500ms at p95 for up to 10,000 snippets. Measurable target for acceptance testing at portfolio scale.
- Q: Should the dashboard endpoint include observability requirements? → A: Log dashboard access with userId and timestamp, consistent with 001-snippet-management Requirement 7. Error conditions also logged.

---

## Dependencies

- Authentication system (JWT, `JwtAuthGuard`, `@CurrentUser`) — user scoping.
- Existing `Snippet` entity and repository.
- Existing `Tag` entity and repository.
- Global `ValidationPipe` configuration.
- PostgreSQL database with `IDX_snippet_owner` index on snippets.

---

## Out of Scope

- Full analytics (time-series, trends, growth rates).
- Public dashboard or cross-user data.
- Dashboard customization (user-configurable sections).
- Dashboard caching or pre-computation.
- Dashboard export (PDF, CSV).
- Charts or visualization data (frontend concern).
- Snippet content in the response (no `sourceCode`, no `description`, no full tags).
- Filtering or date range parameters on the dashboard endpoint.
