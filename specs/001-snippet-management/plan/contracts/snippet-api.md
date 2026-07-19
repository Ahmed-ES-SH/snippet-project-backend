# API Contract: Snippet CRUD

**Feature**: 001-snippet-management
**Base Path**: `/api/v1/snippets`
**Created**: 2026-07-18

---

## Authentication

All endpoints require authentication via JWT token in HTTP-only cookie.

Header: `Authorization: Bearer <token>` (or cookie-based)

---

## Endpoints

### POST /api/v1/snippets

Create a new snippet.

**Request Body**:

```json
{
  "title": "string (required)",
  "description": "string (optional)",
  "sourceCode": "string (required)",
  "language": "string (optional)",
  "visibility": "public | private (default: private)",
  "favorite": "boolean (default: false)",
  "tags": ["string"] (optional)
}
```

**Response: 201 Created**

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "sourceCode": "string",
  "language": "string | null",
  "visibility": "public | private",
  "favorite": "boolean",
  "ownerId": "uuid",
  "tags": [
    { "id": "uuid", "name": "string" }
  ],
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

**Errors**:

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "message": "string", "errors": [...] }` | Validation failed |
| 401 | `{ "message": "string" }` | Not authenticated |

---

### GET /api/v1/snippets

Retrieve all snippets for the authenticated user.

**Response: 200 OK**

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
      "tags": [
        { "id": "uuid", "name": "string" }
      ],
      "createdAt": "ISO 8601 timestamp",
      "updatedAt": "ISO 8601 timestamp"
    }
  ]
}
```

**Errors**:

| Status | Body | Condition |
|--------|------|-----------|
| 401 | `{ "message": "string" }` | Not authenticated |

---

### GET /api/v1/snippets/:id

Retrieve a single snippet by identifier.

**Path Parameters**:

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Snippet identifier |

**Response: 200 OK**

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "sourceCode": "string",
  "language": "string | null",
  "visibility": "public | private",
  "favorite": "boolean",
  "ownerId": "uuid",
  "tags": [
    { "id": "uuid", "name": "string" }
  ],
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

**Errors**:

| Status | Body | Condition |
|--------|------|-----------|
| 401 | `{ "message": "string" }` | Not authenticated |
| 404 | `{ "message": "string" }` | Not found or not owned |

---

### PATCH /api/v1/snippets/:id

Update an existing snippet.

**Path Parameters**:

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Snippet identifier |

**Request Body** (all fields optional):

```json
{
  "title": "string",
  "description": "string",
  "sourceCode": "string",
  "language": "string",
  "visibility": "public | private",
  "favorite": "boolean",
  "tags": ["string"]
}
```

**Response: 200 OK**

```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "sourceCode": "string",
  "language": "string | null",
  "visibility": "public | private",
  "favorite": "boolean",
  "ownerId": "uuid",
  "tags": [
    { "id": "uuid", "name": "string" }
  ],
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

**Errors**:

| Status | Body | Condition |
|--------|------|-----------|
| 400 | `{ "message": "string", "errors": [...] }` | Validation failed |
| 401 | `{ "message": "string" }` | Not authenticated |
| 404 | `{ "message": "string" }` | Not found or not owned |

---

### DELETE /api/v1/snippets/:id

Delete a snippet.

**Path Parameters**:

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Snippet identifier |

**Response: 200 OK**

```json
{
  "message": "Snippet deleted successfully"
}
```

**Errors**:

| Status | Body | Condition |
|--------|------|-----------|
| 401 | `{ "message": "string" }` | Not authenticated |
| 404 | `{ "message": "string" }` | Not found or not owned |

---

## Error Response Format

All errors follow a consistent structure:

```json
{
  "statusCode": "number",
  "message": "string",
  "errors": [
    {
      "field": "string",
      "message": "string"
    }
  ]
}
```

**Notes**:
- `errors` array is present only for validation errors (400)
- `message` is always present and human-readable
- No internal system details are exposed

---

## Supported Languages

The following programming languages are supported for the `language` field:

- JavaScript
- TypeScript
- Python
- Java
- C#
- C++
- Go
- Rust
- Ruby
- PHP
- SQL
- HTML
- CSS
- Shell/Bash
- Other

**Note**: The list is predefined but not enforced at the API level for this MVP. The `language` field accepts any string. Future versions may restrict to the supported list.

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- All identifiers are UUID v4
- Tags are created automatically if they don't exist
- Removing tags from a snippet does not delete the tag record
- Visibility is Public/Private only (no Draft/Archived states)
- Concurrent edits use last-write-wins strategy
