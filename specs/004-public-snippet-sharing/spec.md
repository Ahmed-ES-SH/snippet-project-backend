# Public Snippet Sharing Specification

**Status**: Draft
**Created**: 2026-07-19
**Last Updated**: 2026-07-19
**Feature Number**: 004
**Module**: `src/snippet/`
**Composes with**: `001-snippet-management`, `002-snippet-search-query-engine`, `003-snippet-pagination`

---

## Overview

This feature adds the ability to make a snippet publicly readable through a stable, shareable link. Making a snippet public is driven entirely by its existing **visibility** toggle — there is no separate publishing flow. When a snippet is first set to `public`, the system generates a stable `shareSlug` and stores it. The slug is preserved across visibility toggles, so toggling a snippet private and back to public reuses the same link.

A new, **unauthenticated** read-only endpoint serves the public snippet by slug. Private snippets, deleted snippets, and unknown slugs all return the same generic `404` so the existence of a resource is never revealed. The existing authenticated CRUD API continues to enforce strict ownership; public visibility grants no edit, delete, or read (beyond the public endpoint) rights to anyone other than the owner.

This is a backend-only feature. It does not introduce social features, sharing analytics, collaboration, or any write capability on the public route.

---

## User Scenarios & Testing

### Primary User Scenario (Owner publishes)

1. Authenticated owner sets a snippet's visibility to `public` (via the existing update endpoint).
2. The system generates and persists a `shareSlug` (only if one does not already exist).
3. Owner copies the resulting share URL (`/api/v1/public/snippets/:slug`) and sends it to someone.
4. A recipient (no account needed) opens the URL and reads the snippet; the response contains only public-safe fields.

### Alternate Scenarios

- **Owner toggles back to private**: The snippet is no longer reachable via the public URL; the saved `shareSlug` is retained. Opening the old URL now returns `404`.
- **Owner re-publishes (private → public again)**: The previously generated `shareSlug` is reused; the original share URL works again unchanged.
- **Owner publishes an already-public snippet**: Update is idempotent — the existing `shareSlug` is kept, no new slug is generated, and the response is unchanged.
- **Visitor opens a private / deleted / unknown slug**: The public endpoint returns a generic `404` with no indication of which case occurred.
- **Another user tries to read or modify a public snippet through the private API**: All private-API operations still require ownership; a non-owner receives `404` (not `403`) for both read and write.

### Testing Scenarios

- Verify publishing generates a `shareSlug` only on first transition to `public`.
- Verify re-publishing after unpublishing reuses the same `shareSlug`.
- Verify publishing an already-public snippet does not regenerate the slug.
- Verify the public endpoint returns the snippet for a public slug.
- Verify the public endpoint returns `404` for a private slug, a deleted snippet, and an unknown slug.
- Verify the public response never includes owner identity, `favorite`, or `ownerId`.
- Verify the public endpoint requires no authentication.
- Verify ownership is still enforced on the private CRUD API regardless of visibility.
- Verify slug uniqueness and collision handling.

---

## Functional Requirements

### Requirement 1: Stable `shareSlug` Generation

**Description**: A short, URL-safe, opaque `shareSlug` is generated and stored on a snippet exactly once — the first time its visibility becomes `public`.
**Priority**: Must

#### Acceptance Criteria

- [ ] `shareSlug` is generated only when a snippet transitions to `public` and its current `shareSlug` is null.
- [ ] `shareSlug` is URL-safe: lowercase, alphanumeric, optionally hyphenated, no spaces or special characters.
- [ ] Default slug length is 10 characters (configurable constant).
- [ ] The slug is stored on the snippet entity and is **stable** — toggling visibility private and back to public does **not** regenerate it.
- [ ] The slug is never derived from, or reversible to, the owner's identity.
- [ ] Generation is idempotent: an already-public snippet with a slug is not assigned a new one.

### Requirement 2: Visibility-Driven Publish / Unpublish

**Description**: Making a snippet public or private is performed through the existing visibility field on the update endpoint; no dedicated publish endpoint exists.
**Priority**: Must

#### Acceptance Criteria

- [ ] Setting `visibility = public` publishes the snippet and (if needed) generates a `shareSlug`.
- [ ] Setting `visibility = private` unpublishes the snippet; the stored `shareSlug` is retained, not cleared.
- [ ] Publishing an already-public snippet is a no-op with respect to slug generation.
- [ ] Unpublishing then re-publishing reuses the existing `shareSlug`.
- [ ] Visibility changes are scoped to the snippet owner (ownership enforced).

### Requirement 3: Public Read Endpoint

**Description**: An unauthenticated, read-only endpoint returns a public snippet by its `shareSlug`.
**Priority**: Must

#### Acceptance Criteria

- [ ] `GET /api/v1/public/snippets/:slug` returns the snippet when the slug resolves to a snippet with `visibility = public`.
- [ ] The endpoint requires **no authentication** (not behind the JWT guard).
- [ ] The endpoint is strictly read-only (no mutations, no write side effects).
- [ ] The response uses a dedicated public response shape containing only public-safe fields.

### Requirement 4: Access Control — Public vs Private

**Description**: Public visibility exposes read access via the public endpoint only; it never grants any other access to non-owners.
**Priority**: Must

#### Acceptance Criteria

- [ ] The public endpoint serves only snippets explicitly marked `public`.
- [ ] Public visibility does **not** allow non-owners to read the snippet through the private CRUD API.
- [ ] Public visibility does **not** allow non-owners to update, delete, or change visibility of the snippet.
- [ ] The authenticated CRUD API continues to enforce ownership on every operation regardless of visibility.
- [ ] A non-owner attempting any private-API operation on a public snippet receives `404` (consistent with the existing "never reveal existence" rule), not `403`.

### Requirement 5: Slug Uniqueness and Collision Handling

**Description**: Every generated `shareSlug` is unique across all snippets.
**Priority**: Must

#### Acceptance Criteria

- [ ] `shareSlug` has a unique database constraint.
- [ ] The generator retries with a fresh slug on a uniqueness violation, up to a bounded number of attempts (e.g., 5).
- [ ] After exhausting retries, generation fails with a server error (`500`) rather than persisting a duplicate.
- [ ] No two snippets ever share the same `shareSlug`, including across publish/unpublish cycles.

### Requirement 6: Data Exposure Rules (Public Response)

**Description**: The public response exposes only fields safe for anonymous consumption.
**Priority**: Must

#### Acceptance Criteria

- [ ] **Exposed**: `shareSlug`, `title`, `description`, `language`, `sourceCode`, `tags` (names only), `createdAt`.
- [ ] **Hidden**: `id`, `ownerId`, owner identity/email, `favorite`, `updatedAt`, and any internal/audit fields.
- [ ] The response does not reveal whether the snippet exists when it is private, deleted, or unknown (handled by Requirement 7).
- [ ] The `shareSlug` is also surfaced on the owner's private snippet response (when present) so the owner can obtain the share URL.

### Requirement 7: 404 Behavior

**Description**: Private, deleted, and unknown slugs are indistinguishable to the caller.
**Priority**: Must

#### Acceptance Criteria

- [ ] A slug that resolves to a **private** snippet returns `404`.
- [ ] A slug whose snippet has been **deleted** returns `404`.
- [ ] A slug that does **not exist** returns `404`.
- [ ] All three cases return the same generic `404` message with no differentiation.
- [ ] No timing or error-detail side channel reveals which case occurred.

### Requirement 8: Ownership Rules for the Private API

**Description**: Ownership rules on the existing authenticated snippet API are unchanged by this feature.
**Priority**: Must

#### Acceptance Criteria

- [ ] Only the owner can change a snippet's visibility.
- [ ] Only the owner can read, update, or delete their snippet via the private API.
- [ ] Visibility state (`public`/`private`) does not alter ownership enforcement.
- [ ] A non-owner receives `404` for any private-API operation on a snippet they do not own, regardless of visibility.

---

## Key Entities

### Snippet (modified)

- **Identifier** (`id`): Existing UUID — remains hidden from the public.
- **Visibility**: `public` | `private` (existing enum). Drives publish/unpublish.
- **Share Slug** (`shareSlug`, new): Nullable, unique, URL-safe string. Generated once on first publish; preserved thereafter.
- All existing fields (`title`, `description`, `sourceCode`, `language`, `favorite`, `ownerId`, `tags`, `createdAt`, `updatedAt`) are unchanged.

### Public Snippet Response (new, read model)

A projection containing only: `shareSlug`, `title`, `description`, `language`, `sourceCode`, `tags` (names), `createdAt`.

---

## DTOs

### 1. `PublicSnippetResponseDto` (new)

Read-only response for the public endpoint. Fields:

- `shareSlug: string`
- `title: string`
- `description: string | null`
- `language: string | null`
- `sourceCode: string`
- `tags: string[]` (tag names only)
- `createdAt: string` (ISO 8601)

Excludes `id`, `ownerId`, `favorite`, `updatedAt`, and any owner-identifying data.

### 2. `UpdateSnippetDto` (reused, no change required)

The existing `UpdateSnippetDto` already exposes `visibility: SnippetVisibilityEnum`. No new field is needed; slug generation is triggered in the update service when `visibility` transitions to `public` and `shareSlug` is null.

### 3. `SnippetResponseDto` (modified — owner view)

Add an optional field so the owner can retrieve the share URL:

- `shareSlug: string | null` — present (non-null) only after the snippet has been made public at least once; `null` otherwise.

No other field changes.

### 4. Path / Query notes

- Public route parameter `slug` is a string path segment (the `shareSlug`).
- No request body, query parameters, or auth headers are accepted/required on the public endpoint.

---

## Service Logic

### `ShareSlugGenerator` (new utility/provider)

- Generates a URL-safe random slug of fixed length (default 10 chars) from a cryptographically acceptable random source.
- Returns a candidate slug; collision resolution is delegated to the repository/transaction layer.

### `UpdateSnippetService` (modified)

- On update, detect a transition to `public` where `shareSlug` is currently null.
- If so, generate a `shareSlug` (with collision retry) and persist it atomically with the visibility change.
- If the snippet is already `public` and already has a `shareSlug`, leave the slug unchanged.
- If visibility transitions to `private`, retain the existing `shareSlug` (do not clear it).
- All changes remain scoped to the verified owner.

### `PublicSnippetService` (new)

- `findBySlug(slug)`:
  - Look up the snippet by `shareSlug` **and** `visibility = public`.
  - If not found (private, deleted, or unknown), throw `NotFoundException` (→ `404`).
  - Map the entity to `PublicSnippetResponseDto` (tags reduced to names; sensitive fields omitted).
- Contains no write operations.

### `FindSnippetService` / ownership guard (unchanged)

- Existing ownership enforcement on the private API is unaffected.

---

## Repository Logic

- **Schema change**: Add a nullable `shareSlug` column to the `snippets` table with a **unique index/constraint**. (Hard-deleted snippets naturally free their slug; if soft-delete is introduced later, the unique constraint must account for it so a deleted slug cannot block a new one — see Assumptions.)
- **`findOneBySlugPublic(slug)`**: `SELECT ... WHERE shareSlug = :slug AND visibility = 'public'`. Returns `null` for private/deleted/unknown.
- **Slug persistence with collision handling**: When saving a newly generated slug, catch unique-violation errors, regenerate, and retry up to a bounded attempt count; fail with a server error after exhaustion.
- **Ownership queries** (`findOneById` + `ownerId` check) remain as-is for the private API.

---

## Tests

### Unit — `ShareSlugGenerator`

- Generates slugs of the configured length.
- Generates URL-safe, lowercase, alphanumeric slugs.
- Two independent generations are highly likely distinct (collision probability negligible at length 10).

### Unit — `UpdateSnippetService` (slug behavior)

- Publishing a private snippet with null slug → slug is generated and stored.
- Publishing an already-public snippet with existing slug → slug unchanged (idempotent).
- Unpublishing (public → private) → slug retained, not nulled.
- Re-publishing (private → public) → original slug reused.
- Visibility change to private does not wipe the slug.

### Unit — `PublicSnippetService`

- Public slug → returns mapped `PublicSnippetResponseDto` with only public-safe fields.
- Private snippet slug → `NotFoundException` (`404`).
- Unknown slug → `NotFoundException` (`404`).
- Deleted snippet slug → `NotFoundException` (`404`).
- Response never includes `ownerId`, `favorite`, or `id`.

### Unit — Repository (collision handling)

- Unique constraint enforced; duplicate slug insert rejected.
- Collision triggers regeneration and retry; exhaustion yields a server error.

### Controller / Integration

- `GET /api/v1/public/snippets/:slug` returns `200` with public DTO for a public snippet.
- Same endpoint returns `404` for private, deleted, and unknown slugs.
- Same endpoint requires no `Authorization` header.
- Private CRUD endpoint (e.g., `GET /api/v1/snippets/:id`) still returns `404` to a non-owner even when the snippet is public.
- Owner's `GET /api/v1/snippets/:id` includes `shareSlug` once published.

---

## Success Criteria

- An owner can produce a stable, copyable public link for any snippet in a single visibility toggle.
- The same share link remains valid across unpublish/re-publish cycles without changing.
- Anonymous visitors can read a public snippet with no account and no credentials.
- Private, deleted, and unknown slugs are indistinguishable (all `404`).
- No public response ever leaks owner identity, the internal `id`, or the `favorite` flag.
- Ownership enforcement on the private API is unchanged by public visibility.
- Slug generation never produces a duplicate across the dataset.

---

## Clarifications

### Session 2026-07-19

- Q: Should there be a dedicated publish/unpublish endpoint? → A: No. Publishing is driven by the existing `visibility` field per the PRD (Section 20, line 165).
- Q: Should the slug be regenerated when toggled private and back? → A: No. The PRD (line 201) requires the existing slug be preserved, not regenerated.
- Q: Should owner identity be exposed on the public page? → A: No — owner identity stays fully hidden (confirmed via /speckit.clarify: Option A).
- Q: Which `shareSlug` generation strategy? → A: Random opaque slug + unique constraint + bounded retry (confirmed via /speckit.clarify: Option A). Preserves unguessability/enumerate-resistance.

---

## Assumptions

- "Deleted" means the snippet no longer exists in the `snippets` table (current entity has no soft-delete). If soft-delete is introduced later, the unique constraint on `shareSlug` must be scoped (e.g., partial/conditional unique index) so a soft-deleted slug does not block new generations, and the public lookup must exclude soft-deleted rows — both still resolve to `404`.
- Owner identity (email, display name, `ownerId`) is **confirmed not** exposed on the public response (privacy-first decision, confirmed via /speckit.clarify). This is a deliberate product constraint, not an open assumption; the share URL's surrounding UI may credit the author without the API exposing identity.
- The `shareSlug` is generated server-side; clients cannot supply or influence its value.
- Slug length of 10 characters at a 62-character alphabet yields ~62^10 candidates, making collisions effectively impossible; the retry path is a safety net, not a hot path.
- The existing `SnippetResponseDto` will gain an optional `shareSlug` field; this is the only change to the owner-facing contract.

## Dependencies

- Existing Snippet entity and `SnippetVisibilityEnum` (`public` / `private`).
- Existing authenticated CRUD API and ownership enforcement (`001-snippet-management`).
- Database migration capability to add the `shareSlug` column and unique constraint.

---

## Out of Scope

- Social features, likes, comments, view counts, or sharing analytics.
- Collaboration, multi-owner snippets, or team/shared workspaces.
- Any write, update, delete, or administrative action on the public endpoint.
- Custom/vanity slugs chosen by the user.
- Expiring or revocable-but-tracked share links beyond simple unpublish.
- Public listing, search, or discovery of public snippets (only direct slug access).
