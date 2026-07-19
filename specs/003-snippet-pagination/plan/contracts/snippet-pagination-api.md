# API Contract: Snippet Pagination

**Feature**: 003-snippet-pagination
**Base Path**: `/api/v1/snippets`
**Method**: `GET`
**Created**: 2026-07-19

> This contract documents the **pagination behavior** of the existing `GET /api/v1/snippets` endpoint. The paging query parameters (`page`, `limit`) are already defined by `001-snippet-management`; search/filter/sort parameters are owned by `002-snippet-search-query-engine`. This document focuses on the `meta` response shape, validation, and edge-case behavior. The contract is additive and backward compatible.

---

## Authentication

Required. JWT in HTTP-only cookie (or `Authorization: Bearer`). Unauthenticated → `401`.

---

## Endpoint: GET /api/v1/snippets

### Paging Query Parameters

| Name | Type | Required | Default | Allowed | Description |
|------|------|----------|---------|---------|-------------|
| page | integer | No | 1 | ≥ 1 | Page number |
| limit | integer | No | 20 | 1–100 | Items per page (preserves live endpoint default) |

> All other query parameters (search, language, tags, visibility, favoritesOnly, sortBy, sortOrder) are documented in `002-snippet-search-query-engine` and combine with pagination via AND across constraints, applied before slicing.

### Example Requests

```
GET /api/v1/snippets
GET /api/v1/snippets?page=2&limit=10
GET /api/v1/snippets?search=react&page=3&limit=20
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
    "page": 2,
    "limit": 10,
    "total": 42,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": true
  }
}
```

**Notes**:
- The response shape is **identical** for success, empty, and out-of-range cases (only `data` length and `meta` values differ).
- Results are **always scoped to the authenticated owner**.
- `total` reflects the count after all active search/filter/sort constraints (distinct snippet count).
- An empty result set returns `200` with `"data": []` and `"total": 0`, `"totalPages": 0` — never `404`.
- Out-of-range `page` returns `200` with empty `data` and accurate `meta` (requested `page` echoed).

### Errors

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "statusCode": 400, "message": "Validation failed", "errors": [{ "field": "page" \| "limit", "message": "..." }] }` | Non-numeric / non-integer / out-of-range `page` or `limit` |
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
- A 400 for invalid paging is returned **before** any database query executes.
- No internal details exposed.

---

## Behavior Notes

- **Default request**: `page=1`, `limit=20`, full `meta` returned.
- **Empty result**: `total=0`, `totalPages=0`, `hasNextPage=false`, `hasPreviousPage=false`.
- **Exactly one page** (`total <= limit`): `totalPages=1`, both flags `false`.
- **Last page**: `hasNextPage=false`, `hasPreviousPage=true`.
- **First page, many pages**: `hasNextPage=true`, `hasPreviousPage=false`.
- **Out-of-range page** (`page > totalPages > 0`): empty `data`, `meta.page` echoes requested page, `hasNextPage=false`, `hasPreviousPage=true`.
- **Cross-user isolation**: `ownerId` is injected from JWT; a caller can never see another user's snippets.
- **Frontend consumption**: paging UI (current page, total pages, next/previous enabled state) is driven purely from `meta`; no client-side page math required.
