# Data Model: Dashboard API

**Feature**: 005-dashboard-api
**Created**: 2026-07-19

---

## Overview

This feature introduces no new persistent entities or database schema changes. The dashboard is a read-only aggregation derived entirely from existing `Snippet` and `Tag` entities. The only new data structures are response DTOs (read models) returned by the dashboard endpoint.

---

## Existing Entities Used

### Snippet (existing, read-only)

All dashboard queries are scoped to the authenticated user's snippets via `ownerId`. The dashboard reads but never writes to the `snippets` table.

| Field | Type | Used By |
|-------|------|---------|
| id | uuid (PK) | Recent Activity |
| title | varchar(255) | Recent Activity |
| language | varchar(100) | Counts (public/private), Language Ranking, Recent Activity |
| visibility | enum(`public`,`private`) | Counts |
| favorite | boolean | Counts |
| ownerId | uuid | All queries (scoping) |
| tags | ManyToMany → Tag | Tag Ranking |
| createdAt | timestamptz | Recent Activity (tie-breaking) |
| updatedAt | timestamptz | Recent Activity (primary sort) |

### Tag (existing, read-only)

Tag ranking is derived from the `snippet_tags` join table and `tags` entity.

| Field | Type | Used By |
|-------|------|---------|
| id | uuid (PK) | Join table reference |
| name | varchar(100) | Tag Ranking |

### snippet_tags (existing join table, read-only)

| Column | Type | Purpose |
|--------|------|---------|
| snippetId | uuid | FK to snippets |
| tagId | uuid | FK to tags |

---

## Response Models (NEW, read-only)

### DashboardResponseDto

Top-level response shape returned by `GET /api/v1/dashboard`.

```json
{
  "counts": { "total": 0, "public": 0, "private": 0, "favorite": 0 },
  "languages": [],
  "tags": [],
  "recentActivity": []
}
```

### DashboardCountsDto

| Field | Type | Constraints |
|-------|------|-------------|
| total | number | Non-negative integer |
| public | number | Non-negative integer; `total = public + private` |
| private | number | Non-negative integer; `total = public + private` |
| favorite | number | Non-negative integer; `favorite <= total` |

### DashboardLanguageDto

| Field | Type | Constraints |
|-------|------|-------------|
| name | string | Non-empty; from `snippet.language` |
| count | number | Positive integer |

Ordered by `count` descending, then `name` ascending for ties.

### DashboardTagDto

| Field | Type | Constraints |
|-------|------|-------------|
| name | string | Non-empty; from `tag.name` |
| count | number | Positive integer |

Ordered by `count` descending, then `name` ascending for ties.

### DashboardActivityDto

| Field | Type | Constraints |
|-------|------|-------------|
| id | string (uuid) | Snippet identifier |
| title | string | Snippet title |
| language | string \| null | Programming language |
| visibility | string | `'public'` or `'private'` |
| favorite | boolean | Favorite status |
| updatedAt | string (ISO 8601) | Primary sort key (descending) |
| createdAt | string (ISO 8601) | Tie-breaking sort key (descending) |

Excludes: `sourceCode`, `description`, `tags` (full objects), `ownerId`.

---

## Query Patterns

### Counts Query

Four independent `count()` calls, each with a different `where` clause:

```
COUNT(*) WHERE ownerId = :userId                          → total
COUNT(*) WHERE ownerId = :userId AND visibility = 'public' → public
COUNT(*) WHERE ownerId = :userId AND visibility = 'private' → private
COUNT(*) WHERE ownerId = :userId AND favorite = true       → favorite
```

### Language Ranking Query

```
SELECT language AS name, COUNT(*) AS count
FROM snippets
WHERE ownerId = :userId AND language IS NOT NULL
GROUP BY language
ORDER BY count DESC, name ASC
LIMIT :limit
```

### Tag Ranking Query

```
SELECT tag.name AS name, COUNT(*) AS count
FROM tags tag
INNER JOIN snippet_tags st ON tag.id = st.tagId
INNER JOIN snippets s ON st.snippetId = s.id
WHERE s.ownerId = :userId
GROUP BY tag.name
ORDER BY count DESC, name ASC
LIMIT :limit
```

### Recent Activity Query

```
SELECT id, title, language, visibility, favorite, updatedAt, createdAt
FROM snippets
WHERE ownerId = :userId
ORDER BY updatedAt DESC, createdAt DESC
LIMIT :limit
```

---

## Validation Rules (from Requirements)

- All counts are non-negative integers (never null, never undefined).
- `totalCount = publicCount + privateCount` always holds.
- `favoriteCount <= totalCount` always holds.
- Language entries exclude null languages.
- Tag entries are derived from the existing tag normalization (lowercase, trimmed).
- Recent activity excludes `sourceCode`, `description`, and `tags` objects.
- Empty data returns valid structure with zero counts and empty arrays (no 404).

---

## Indexes Leveraged

- `IDX_snippet_owner` (existing) on `snippets.ownerId` — all dashboard queries benefit from this index.
- No new indexes required for portfolio-scale data (up to 10,000 snippets per user).
