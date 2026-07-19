# API Contract: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Base Path**: `/api/v1/public/snippets`
**Created**: 2026-07-19

> This contract documents (a) the new unauthenticated public read endpoint and (b) the additive side effect on the existing `PATCH /api/v1/snippets/:id` publish/unpublish flow and the owner `SnippetResponseDto`. It is backend-only and read-only on the public route.

---

## 1. Public Read Endpoint

### Authentication

**None.** The route is decorated with `@Public()` and bypasses the global `JwtAuthGuard`. No cookie or `Authorization` header is required or expected.

### Endpoint: `GET /api/v1/public/snippets/:slug`

#### Path Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| slug | string | Yes | The `shareSlug` of a public snippet |

#### Response: `200 OK`

```json
{
  "shareSlug": "a1b2c3d4e5",
  "title": "Debounce in React",
  "description": "A small utility for debouncing callbacks.",
  "language": "TypeScript",
  "sourceCode": "export function debounce(fn, ms) { ... }",
  "tags": ["react", "utility", "hooks"],
  "createdAt": "2026-07-18T10:30:00.000Z"
}
```

- Returned **only** when the slug resolves to a snippet with `visibility = public`.
- `tags` is an array of tag **names** (strings), not tag objects.
- No `id`, `ownerId`, owner identity, `favorite`, or `updatedAt` is present.

#### Errors

| Status | Body | Condition |
|--------|------|-----------|
| 404 | `{ "statusCode": 404, "message": "Snippet not found" }` | Slug is **private**, **deleted**, or **unknown** — all return the same generic 404 |
| 400 | `{ "statusCode": 400, "message": "Validation failed", "errors": [{ "field": "slug", "message": "..." }] }` | Malformed slug path segment (if validated) |

> No timing or message differentiation reveals whether the slug exists but is private vs. does not exist.

---

## 2. Publish / Unpublish Side Effect (existing endpoint)

### Endpoint: `PATCH /api/v1/snippets/:id` (authenticated, owner-only)

No new request fields. The existing `UpdateSnippetDto.visibility` (`public` | `private`) drives sharing:

- `visibility: "public"` **and** `shareSlug` currently `null` → system generates and persists a `shareSlug` within the update transaction.
- `visibility: "public"` **and** `shareSlug` already set → no regeneration (idempotent).
- `visibility: "private"` → `shareSlug` is **retained** (not cleared); the public URL stops working (returns 404).
- Re-publishing (`private` → `public`) reuses the existing `shareSlug`.

#### Response: `200 OK` (owner view, abbreviated)

```json
{
  "id": "uuid",
  "title": "Debounce in React",
  "description": "A small utility for debouncing callbacks.",
  "sourceCode": "export function debounce(fn, ms) { ... }",
  "language": "TypeScript",
  "visibility": "public",
  "favorite": false,
  "ownerId": "uuid",
  "tags": [{ "id": "uuid", "name": "react" }],
  "createdAt": "2026-07-18T10:30:00.000Z",
  "updatedAt": "2026-07-18T11:00:00.000Z",
  "shareSlug": "a1b2c3d4e5"
}
```

- `shareSlug` is **new** and optional: `null` until the snippet has been made public at least once; thereafter the stable slug.

---

## 3. Access-Control Summary

| Caller | Endpoint | Result |
|--------|----------|--------|
| Anonymous | `GET /api/v1/public/snippets/:slug` (public snippet) | `200` with public DTO |
| Anonymous | `GET /api/v1/public/snippets/:slug` (private/deleted/unknown) | `404` |
| Owner | `PATCH /api/v1/snippets/:id` (set visibility) | `200`; slug generated/retained as above |
| Non-owner | `GET /api/v1/snippets/:id` (even if public) | `404` (ownership enforced) |
| Non-owner | `PATCH/DELETE /api/v1/snippets/:id` (even if public) | `404` (ownership enforced) |
| Anyone | Any write on `/api/v1/public/snippets/*` | Not exposed (read-only) |

---

## 4. Error Response Format (consistent across the API)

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

## 5. Behavior Notes

- **Stable link**: the same `shareSlug` survives unpublish/re-publish cycles.
- **Read-only public surface**: no `POST`/`PATCH`/`DELETE` under `/api/v1/public/snippets`.
- **Minimum exposure**: owner identity, internal `id`, and `favorite` are never returned publicly.
- **Discovery**: there is no public list/search; only direct slug access (explicitly out of scope).
