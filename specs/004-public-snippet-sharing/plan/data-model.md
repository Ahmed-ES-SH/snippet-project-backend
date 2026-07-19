# Data Model: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Created**: 2026-07-19

---

## Overview

This feature adds a single new persistent column (`shareSlug`) to the existing `Snippet` entity and introduces two response DTOs (one new public-safe projection, one additive field on the owner response). No new entities, no new relationships, and no new query parameters on existing endpoints. The publish/unpublish behavior is driven entirely by the existing `visibility` enum field.

---

## Entity: Snippet (EXTENDED)

Existing `snippets` table gains one nullable, unique-indexed column. All other columns and relationships (tags via `snippet_tags`, `ownerId`, etc.) are unchanged.

| Field | Type | Nullable | Index | Notes |
|-------|------|----------|-------|-------|
| id | uuid (PK) | no | PK | unchanged |
| title | varchar(255) | no | — | unchanged |
| description | text | yes | — | unchanged |
| sourceCode | text | no | — | unchanged |
| language | varchar(100) | yes | — | unchanged |
| visibility | enum(`public`,`private`) | no | — | unchanged; drives publish/unpublish |
| favorite | boolean | no | — | unchanged; hidden from public response |
| ownerId | uuid | no | `IDX_snippet_owner` | unchanged; hidden from public response |
| tags | ManyToMany → Tag | — | `snippet_tags` | unchanged |
| **shareSlug** | **varchar(10)** | **yes** | **`uq_snippet_share_slug` (unique)** | **NEW** — URL-safe, generated once on first publish |
| createdAt | timestamptz | no | — | unchanged |
| updatedAt | timestamptz | no | — | unchanged |

### shareSlug Rules (from Requirements)

- Generated **only** when `visibility` transitions to `public` and `shareSlug` is currently `null`.
- Length fixed at 10 URL-safe characters (lowercase base62).
- Unique across all rows (unique index enforces this).
- **Preserved** when toggled back to `private`; **reused** on re-publish; never regenerated while a value exists.
- Never derived from, or reversible to, the owner's identity.

### Lifecycle / State Transition

```
                 (visibility set to public, shareSlug == null)
   [private, slug=null]  ───────────────────────────────►  [public, slug=abc123]
        │                                                      │
        │ (visibility set to private)                          │ (unpublish)
        │                                                      │
        └────────────────── [private, slug=abc123] ◄───────────┘
                                    │
                     (visibility set to public again)
                                    └──►  [public, slug=abc123]   (reused, NOT regenerated)
```

Already-public + existing slug → update is a no-op for slug generation.

---

## Response Model: PublicSnippetResponseDto (NEW)

Read-only projection returned by `GET /api/v1/public/snippets/:slug`. Contains only public-safe fields.

| Field | Type | Source | Notes |
|-------|------|--------|-------|
| shareSlug | string | `snippet.shareSlug` | The slug used in the URL |
| title | string | `snippet.title` | |
| description | string \| null | `snippet.description` | |
| language | string \| null | `snippet.language` | |
| sourceCode | string | `snippet.sourceCode` | |
| tags | string[] | `snippet.tags[].name` | Tag **names only** (not tag ids) |
| createdAt | string (ISO 8601) | `snippet.createdAt` | |

**Excluded (by design)**: `id`, `ownerId`, owner identity/email, `favorite`, `updatedAt`, any audit/internal fields.

---

## Response Model: SnippetResponseDto (owner view — EXTENDED)

Additive, backward-compatible change so the owner can retrieve the share URL.

| Field | Type | Change |
|-------|------|--------|
| (all existing fields) | — | unchanged |
| **shareSlug** | **string \| null** | **NEW (optional)** — present (non-null) only after the snippet has been public at least once; `null` otherwise |

---

## Validation Rules (from Requirements)

- `shareSlug` values are server-generated; clients cannot supply them (no DTO field accepts it).
- `visibility` transition to `public` with a null `shareSlug` MUST result in a generated, unique, non-null value before the transaction commits.
- Public lookup MUST filter `visibility = 'public'`; any other state resolves to `null` → 404.
- Unique constraint violation on save MUST NOT persist a duplicate; bounded retry then server error.

---

## Indexes Leveraged / Added

- `uq_snippet_share_slug` (NEW, unique) on `shareSlug` — enforces uniqueness and accelerates public lookups.
- `IDX_snippet_owner` (existing) — ownership scoping on the private API (unchanged).
