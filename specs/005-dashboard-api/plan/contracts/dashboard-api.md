# API Contract: Dashboard API

**Feature**: 005-dashboard-api
**Base Path**: `/api/v1/dashboard`
**Created**: 2026-07-19

> This contract documents the single dashboard endpoint that returns aggregated summary data for the authenticated user's snippets. It is backend-only and read-only.

---

## 1. Dashboard Endpoint

### Authentication

**Required.** The route is protected by the global `JwtAuthGuard`. A valid JWT cookie must be present. The user's identity is extracted from the token; `ownerId` is never accepted from client input.

### Endpoint: `GET /api/v1/dashboard`

#### Query Parameters

| Name | Type | Required | Default | Max | Description |
|------|------|----------|---------|-----|-------------|
| languagesLimit | integer | No | 10 | 25 | Max number of language entries to return |
| tagsLimit | integer | No | 10 | 25 | Max number of tag entries to return |
| activityLimit | integer | No | 5 | 25 | Max number of recent activity entries to return |

#### Response: `200 OK`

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

##### Response Field Details

**counts**

| Field | Type | Always Present | Description |
|-------|------|----------------|-------------|
| total | number | Yes | Total snippet count for the user |
| public | number | Yes | Snippets with `visibility = 'public'` |
| private | number | Yes | Snippets with `visibility = 'private'` |
| favorite | number | Yes | Snippets with `favorite = true` |

Invariant: `total = public + private`

**languages**

| Field | Type | Always Present | Description |
|-------|------|----------------|-------------|
| name | string | Yes | Programming language name |
| count | number | Yes | Number of snippets using this language |

- Ordered by `count` descending, then `name` ascending for ties.
- Excludes snippets with `null` language.
- Limited by `languagesLimit` (default 10, max 25).

**tags**

| Field | Type | Always Present | Description |
|-------|------|----------------|-------------|
| name | string | Yes | Tag name |
| count | number | Yes | Number of snippets with this tag |

- Ordered by `count` descending, then `name` ascending for ties.
- Limited by `tagsLimit` (default 10, max 25).

**recentActivity**

| Field | Type | Always Present | Description |
|-------|------|----------------|-------------|
| id | string (uuid) | Yes | Snippet identifier |
| title | string | Yes | Snippet title |
| language | string \| null | Yes | Programming language (may be null) |
| visibility | string | Yes | `'public'` or `'private'` |
| favorite | boolean | Yes | Favorite status |
| updatedAt | string (ISO 8601) | Yes | Last update timestamp |
| createdAt | string (ISO 8601) | Yes | Creation timestamp |

- Ordered by `updatedAt` descending, then `createdAt` descending for ties.
- Limited by `activityLimit` (default 5, max 25).
- Excludes `sourceCode`, `description`, and `tags` objects.

#### Empty State Response

For a user with zero snippets:

```json
{
  "counts": { "total": 0, "public": 0, "private": 0, "favorite": 0 },
  "languages": [],
  "tags": [],
  "recentActivity": []
}
```

No 404 is ever returned for empty data. The dashboard always returns 200 for authenticated users.

---

## 2. Errors

| Status | Body | Condition |
|--------|------|-----------|
| 401 | `{ "statusCode": 401, "message": "Unauthorized" }` | No valid JWT cookie |
| 500 | `{ "statusCode": 500, "message": "Internal server error" }` | Unexpected server failure |

No validation errors are possible (query parameters are all optional with defaults).

---

## 3. Error Response Format (consistent across the API)

```json
{
  "statusCode": "number",
  "message": "string",
  "errors": [ { "field": "string", "message": "string" } ]
}
```

- `errors` present only for validation errors (`400`).
- No internal details exposed.

---

## 4. Behavior Notes

- **Read-only**: no mutations, no writes, no state changes.
- **User-scoped**: all data is scoped to the authenticated user's `ownerId`.
- **Single response**: all dashboard sections returned in one call.
- **Deterministic**: tie-breaking in rankings is alphabetical by name.
- **Performance**: target under 500ms at p95 for up to 10,000 snippets per user.
