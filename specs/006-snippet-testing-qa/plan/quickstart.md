# Quickstart: Snippet Module Testing & QA

**Feature**: 006-snippet-testing-qa
**Created**: 2026-07-19

---

## Overview

This guide gets you started implementing the backend test layer for the Snippet module. The implementation target is the existing `src/snippet/` module (features `001`–`005`). No new runtime code is required — only test files and shared fixtures.

---

## Prerequisites

- Node.js 18+ and the existing NestJS backend checked out.
- `npm install` already run (Jest + `@nestjs/testing` available).
- No database or external service needed.

---

## Step 1 — Create Shared Fixtures

Create `src/snippet/test/factories/` with:

| File | Purpose |
|------|---------|
| `user.factory.ts` | `makeUser(overrides?)` — distinct owner/non-owner ids |
| `snippet.factory.ts` | `makeSnippet(overrides?)` — defaults + tags/shareSlug/ownerId |
| `tag.factory.ts` | `makeTag(overrides?)` — unique names |

---

## Step 2 — Unit Tests (Services, Mocked Repos)

For each service in `src/snippet/services/`, add a co-located `*.service.spec.ts`:

| Spec | Key assertions |
|------|----------------|
| `create-snippet.service.spec.ts` | builds entity, assigns owner, defaults, delegates tag resolution |
| `update-snippet.service.spec.ts` | partial update, timestamp, slug generation/retention on visibility change |
| `find-snippet.service.spec.ts` | QueryBuilder composition: owner, search tokens, language IN, tag OR, visibility, favorites, sort, pagination |
| `delete-snippet.service.spec.ts` | removes snippet + tag relations; uniform 404 |
| `resolve-tags.service.spec.ts` | creates missing tags, associates |
| `tag-cleanup.service.spec.ts` | prunes orphan tags, keeps in-use |
| `dashboard.service.spec.ts` | counts, top languages/tags, recent activity, owner-scoped, zero-state |

---

## Step 3 — Guard Unit Test

`src/snippet/guards/snippet-ownership.guard.spec.ts`:
- Allows owner; blocks non-owner identically to missing resource.

---

## Step 4 — Controller Unit Test

`src/snippet/snippet.controller.spec.ts`:
- Controller with all services mocked; verify it delegates and maps responses/errors.

---

## Step 5 — Integration Test (HTTP → Mocked Repo)

`src/snippet/snippet.integration.spec.ts`:
- Boot `SnippetModule` via `Test.createTestingModule` with **mocked repositories** (no DB).
- Stub auth context for protected routes; omit it for the public route.
- Cover: create (201/400), list (200 + meta), get-by-id (200/404 uniform), patch (200/404/400), delete (200/404), public read (200 no-auth / 404 uniform), dashboard (200 + aggregates / zero-state).

---

## Step 6 — Run & Verify

```bash
npm run test -- snippet     # run snippet test files
npm run test                # full suite green
npm run test:cov            # informational coverage (not gating)
```

---

## Definition of Done

- All "Must" requirements in `spec.md` have ≥1 passing test.
- Full suite green in a single `npm run test`.
- No external infrastructure required.
- Fixtures shared; no duplicated setup.
