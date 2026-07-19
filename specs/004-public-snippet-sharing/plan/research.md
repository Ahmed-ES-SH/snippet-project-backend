# Research: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Created**: 2026-07-19

> Resolves all technical unknowns from the Technical Context. The spec carried no `NEEDS CLARIFICATION` markers; research here validates the chosen approaches against project conventions and best practice.

---

## Topic 1: Stable, unguessable slug generation

- **Decision**: Generate the slug from `crypto.randomBytes` (Node `crypto` module, available without extra deps), encode to a URL-safe base62 alphabet, lowercase, fixed length 10.
- **Rationale**:
  - Cryptographically strong randomness makes slugs unguessable → prevents enumeration of public snippets and any correlation to private ones.
  - Base62 (a–z, A–Z, 0–9) is URL-safe without escaping; lowercasing avoids case-sensitivity issues in URLs.
  - 10 chars over 62 symbols ≈ 62^10 ≈ 8.4e17 space → collision probability negligible; retry path is a safety net only.
- **Alternatives considered**:
  - Deterministic from UUID (base62 of the primary key): collision-free by construction, but enumerable/guessable and reveals creation order → rejected (clarified Option B/C not chosen).
  - Human-readable slug from the title: collides, needs sanitization, leaks content → out of scope (vanity slugs explicitly excluded).

## Topic 2: TypeORM unique constraint + collision handling

- **Decision**: `shareSlug` column decorated with `@Index({ unique: true })` (DB unique index). Inside `UpdateSnippetService`'s existing `dataSource.transaction`, generate the slug, assign to the entity, and `manager.save`. On a unique-violation error (PostgreSQL `23505`), regenerate and retry up to 5 attempts; after exhaustion, let the error surface as a server error (500) rather than persisting a duplicate.
- **Rationale**: Unique index is the authoritative guarantee of uniqueness; the app-level retry handles the astronomically rare collision cleanly within one request.
- **Alternatives considered**:
  - Application-level uniqueness check before insert: subject to TOCTOU race → rejected in favor of DB constraint.
  - Deterministic slug (no retry needed): rejected per Topic 1.

## Topic 3: Bypassing the global `JwtAuthGuard`

- **Decision**: Use the existing `@Public()` decorator (`IS_PUBLIC_KEY` metadata) on `PublicSnippetController` (and/or its `@Get(':slug')` handler). The global `JwtAuthGuard` (registered via `APP_GUARD` in `app.module.ts`) already honors `IS_PUBLIC_KEY` to skip authentication for marked routes.
- **Rationale**: Reuses the project's established public-route mechanism; no new guard plumbing; keeps auth enforced everywhere by default (Constitution IV).
- **Alternatives considered**: Disabling the guard globally / route allow-listing → rejected (less safe, diverges from convention).

## Topic 4: 404-without-leak semantics

- **Decision**: `PublicSnippetService.findBySlug` returns `null` for any non-public case (private, deleted, or unknown slug) and the controller/service throws a single `NotFoundException` with a generic message. No differential status, message, or timing.
- **Rationale**: Compliance with Constitution IV ("Public endpoints should return only the minimum information required") and the spec's Requirement 7. Prevents attackers from probing which slugs exist or whether a slug is merely private.
- **Alternatives considered**: Differentiating 404 (unknown) vs 403 (private) → rejected; would leak existence.

## Topic 5: Migration pattern

- **Decision**: Add a new timestamped migration file (e.g., `<timestamp>-AddShareSlug.ts`) alongside `src/database/migrations/1783700384131-InitialMigration.ts` that `ADD COLUMN share_slug varchar(10) NULL` and creates a unique index `uq_snippet_share_slug`. Synchronization is disabled in the project, so the migration is the source of truth.
- **Rationale**: Matches the project's existing migration-based schema workflow; keeps `shareSlug` nullable so pre-existing rows are unaffected and only populated on first publish.
- **Alternatives considered**: `synchronize: true` → project disables it; rejected.

---

## Consolidated Decisions

| # | Decision | Source |
|---|----------|--------|
| 1 | Random base62 slug, 10 chars, lowercase | Clarified Option A / Topic 1 |
| 2 | Unique index + bounded retry (≤5), exhaust → 500 | Topic 2 |
| 3 | `@Public()` decorator for the public controller | Topic 3 |
| 4 | Single generic 404 for private/deleted/unknown | Topic 4 / Requirement 7 |
| 5 | New migration adds nullable unique `shareSlug` | Topic 5 |
| 6 | Owner identity hidden on public response | Clarified Option A / Requirement 6 |
| 7 | Slug preserved across visibility toggles | PRD line 201 / Requirement 2 |
