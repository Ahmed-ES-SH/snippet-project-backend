# API Contract: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
**Base Path**: `/api/v1/snippets`
**Method**: `GET`
**Created**: 2026-07-19

> This contract extends the `GET /api/v1/snippets` endpoint defined in `001-snippet-management`. Only the query parameters and behavior are specified here; the response envelope is unchanged.

---

## Authentication

Required. JWT in HTTP-only cookie (or `Authorization: Bearer`). Unauthenticated → `401`.

---

## Endpoint: GET /api/v1/snippets

### Query Parameters

| Name | Type | Required | Default | Allowed | Description |
|------|------|----------|---------|---------|-------------|
| page | integer | No | 1 | ≥ 1 | Page number |
| limit | integer | No | 20 | 1–100 | Items per page |
| search | string | No | — | free text | Case-insensitive partial match across title, description, language, tag names. Whitespace-split into AND-combined tokens. Empty/whitespace → ignored. |
| language | string or string[] | No | — | any language value | Exact, case-insensitive match. Comma-separated (`language=ts,py`) or repeated (`language=ts&language=py`). OR within facet. |
| tags | string or string[] | No | — | any tag name | Case-insensitive match. Comma-separated or repeated. Snippet matches if it has **at least one** of the tags (OR within facet). |
| visibility | string | No | `all` | `all`, `public`, `private` | `all` applies no restriction. |
| favoritesOnly | boolean | No | `false` | `true`, `false` | Restricts to `favorite = true`. |
| sortBy | string | No | `createdAt` | `createdAt`, `updatedAt`, `title` | Sort field. |
| sortOrder | string | No | `DESC` | `ASC`, `DESC` | Sort direction. |

### Example Requests

```
GET /api/v1/snippets?search=react+hooks
GET /api/v1/snippets?language=typescript&tags=react,hooks&visibility=public&favoritesOnly=true
GET /api/v1/snippets?sortBy=title&sortOrder=ASC&page=2&limit=12
```

### Response: 200 OK

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "string",
      "description": "string | null",
      "sourceCode": "string",
      "language": "string | null",
      "visibility": "public | private",
      "favorite": "boolean",
      "ownerId": "uuid",
      "tags": [{ "id": "uuid", "name": "string" }],
      "createdAt": "ISO 8601 timestamp",
      "updatedAt": "ISO 8601 timestamp"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

**Notes**:
- Results are **always scoped to the authenticated owner**.
- An empty result set returns `200` with `"data": []` and `"total": 0` — never `404`.
- All active filters (search + facets + sort + pagination) are combined; OR within a facet, AND across facets.

### Errors

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "statusCode": 400, "message": "Validation failed", "errors": [{ "field": "...", "message": "..." }] }` | Invalid enum (`sortBy`, `sortOrder`, `visibility`), out-of-range `page`/`limit`, or non-boolean `favoritesOnly` |
| 401 | `{ "statusCode": 401, "message": "..." }` | Not authenticated |

### Error Response Format (consistent across the API)

```json
{
  "statusCode": "number",
  "message": "string",
  "errors": [
    { "field": "string", "message": "string" }
  ]
}
```

- `errors` present only for validation errors (400).
- No internal details exposed.

---

## Behavior Notes

- **Empty search text**: ignored (no restriction); returns snippets matching other filters.
- **Multiple tags**: snippet matches if it has any selected tag (OR); combined with other facets via AND.
- **Conflicting filters** (e.g., `visibility=public` + `favoritesOnly=true` with no public favorites): valid combination returning an empty result, HTTP 200 — not an error.
- **Page beyond `totalPages`**: empty `data` with correct `meta`.
- **Cross-user isolation**: `ownerId` is injected from JWT; a caller can never see another user's snippets.
- **Performance target**: search/filter responses p95 < 500ms (PRD §16.1).
