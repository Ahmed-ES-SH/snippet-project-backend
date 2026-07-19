# Tasks: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Plan**: specs/004-public-snippet-sharing/plan/IMPL_PLAN.md
**Spec**: specs/004-public-snippet-sharing/spec.md
**Status**: Draft
**Created**: 2026-07-19

---

## Context

This feature adds public, read-only sharing of snippets to the existing `snippet/` module. A snippet becomes shareable when its `visibility` is set to `public` via the existing `PATCH /api/v1/snippets/:id`; on first publish a stable, unique `shareSlug` is generated and preserved across subsequent visibility toggles. A new unauthenticated endpoint `GET /api/v1/public/snippets/:slug` returns a public-safe projection. Private/deleted/unknown slugs return a single generic 404. Ownership on the private API is unchanged.

Tests are included because the spec's **Tests** section explicitly enumerates required unit and integration coverage.

**Tech**: NestJS 11, TypeScript, TypeORM, PostgreSQL, class-validator, Jest. Global `JwtAuthGuard` (APP_GUARD); public route uses the existing `@Public()` decorator.

---

## Phase 1: Setup

- [ ] T001 Confirm the `snippet/` module builds cleanly and the required primitives exist: `Snippet` entity (`src/snippet/entities/snippet.entity.ts`), `UpdateSnippetService` (`src/snippet/services/update-snippet.service.ts`), `SnippetModule` (`src/snippet/snippet.module.ts`), `@Public()` decorator (`src/auth/decorators/public.decorator.ts`), global `JwtAuthGuard` in `src/app.module.ts` — run `pnpm lint && pnpm typecheck`
- [ ] T002 [P] Confirm migration workflow: `synchronize` is disabled and existing migration `src/database/migrations/1783700384131-InitialMigration.ts` is the schema baseline; note the timestamp convention for a new migration file

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Schema and the slug generator that every user story depends on.

- [ ] T003 Add nullable, unique `shareSlug` column to the `Snippet` entity in `src/snippet/entities/snippet.entity.ts` — `@Index('uq_snippet_share_slug', { unique: true })` + `@Column({ type: 'varchar', length: 10, nullable: true }) shareSlug: string | null;`
- [ ] T004 Create migration `src/database/migrations/<timestamp>-AddShareSlug.ts` that adds `share_slug varchar(10) NULL` to `snippets` and creates unique index `uq_snippet_share_slug`, with a working `down()` that drops both
- [ ] T005 [P] Implement `ShareSlugGenerator` in `src/snippet/share-slug.generator.ts` — `@Injectable()` provider exposing `generate(): string` using `crypto.randomBytes` → lowercase URL-safe base62, fixed length 10
- [ ] T006 [P] Add `src/snippet/share-slug.generator.spec.ts` — assert generated slugs are length 10, match `^[a-z0-9]+$`, and are distinct across many generations
- [ ] T007 Register `ShareSlugGenerator` in `SnippetModule` providers (`src/snippet/snippet.module.ts`)

**Independent test criteria (Phase 2)**: `pnpm typecheck` passes; `share-slug.generator.spec.ts` passes; migration applies and rolls back cleanly against a scratch DB.

**⚠️ CHECKPOINT**: No user story work begins until Phase 2 is complete.

---

## Phase 3: [US1] Owner publishes and receives a stable share link (Spec Req 1, 2, 5 — P1)

**Goal**: Setting a snippet's visibility to `public` generates a stable, unique `shareSlug` (once), and the owner can read it back from the snippet response.

- [ ] T008 [US1] Extend `UpdateSnippetService.update` in `src/snippet/services/update-snippet.service.ts` to detect a transition to `public` where `snippet.shareSlug === null`, and within the existing `dataSource.transaction` generate + assign a slug via `ShareSlugGenerator` before `manager.save`
- [ ] T009 [US1] Add bounded collision handling in the same service: on a PostgreSQL unique-violation (`23505`) during save, regenerate and retry up to 5 attempts; after exhaustion rethrow (surfaces as 500) — never persist a duplicate
- [ ] T010 [US1] Ensure idempotency & retention in the same service: an already-`public` snippet with an existing slug is left unchanged, and setting `visibility = private` retains `shareSlug` (never cleared)
- [ ] T011 [US1] Inject `ShareSlugGenerator` into `UpdateSnippetService` constructor and confirm it is provided by `SnippetModule`
- [ ] T012 [P] [US1] Add optional `shareSlug?: string | null` (with `@ApiPropertyOptional`) to `SnippetResponseDto` in `src/snippet/dto/snippet-response.dto.ts`
- [ ] T013 [P] [US1] Extend `src/snippet/services/update-snippet.service.spec.ts`: publish (private→public, null slug) generates and stores a slug; already-public keeps slug (idempotent); unpublish (public→private) retains slug; re-publish (private→public) reuses the same slug; visibility change to private does not null the slug
- [ ] T014 [P] [US1] Extend `src/snippet/services/update-snippet.service.spec.ts` for collision handling: a mocked unique-violation triggers regeneration/retry; exhausting retries throws

**Independent test criteria (US1)**: With a mocked repository/generator, updating a private snippet to `public` yields a non-null unique `shareSlug`; toggling private then public reuses the identical slug; the owner `SnippetResponseDto` exposes `shareSlug` (null before first publish).

---

## Phase 4: [US2] Anonymous visitor reads a public snippet by slug (Spec Req 3, 6 — P1)

**Goal**: `GET /api/v1/public/snippets/:slug` returns a public-safe snippet without authentication.

- [ ] T015 [US2] Create `PublicSnippetResponseDto` in `src/snippet/dto/public-snippet-response.dto.ts` with only `shareSlug`, `title`, `description`, `language`, `sourceCode`, `tags: string[]` (names), `createdAt` — with `@ApiProperty`/`@ApiPropertyOptional` annotations; no `id`, `ownerId`, owner identity, `favorite`, or `updatedAt`
- [ ] T016 [US2] Implement `PublicSnippetService` in `src/snippet/services/public-snippet.service.ts` with `findBySlug(slug)` querying `findOne({ where: { shareSlug: slug, visibility: PUBLIC }, relations: { tags: true } })`, mapping the entity to `PublicSnippetResponseDto` (tags → names); no write operations
- [ ] T017 [US2] Create `PublicSnippetController` in `src/snippet/public-snippet.controller.ts` — `@ApiTags('Public Snippets')`, `@Public()`, `@Controller('public/snippets')`, `@Get(':slug')` returning `PublicSnippetResponseDto`; add `@ApiOperation`/`@ApiParam`/`@ApiResponse` (200, 404)
- [ ] T018 [US2] Register `PublicSnippetController` (controllers) and `PublicSnippetService` (providers) in `SnippetModule` (`src/snippet/snippet.module.ts`)
- [ ] T019 [P] [US2] Add `src/snippet/services/public-snippet.service.spec.ts`: public slug returns a mapped DTO with only public-safe fields (assert `id`, `ownerId`, `favorite`, `updatedAt` absent; tags are strings)
- [ ] T020 [P] [US2] Add `src/snippet/public-snippet.controller.spec.ts`: `GET :slug` returns 200 for a public snippet and requires no auth (route marked `@Public()`)

**Independent test criteria (US2)**: An unauthenticated request for a public slug returns 200 with exactly the public-safe fields; the response never contains owner identity, internal `id`, or `favorite`.

---

## Phase 5: [US3] Non-public slugs and unauthorized access are hidden (Spec Req 4, 7, 8 — P2)

**Goal**: Private, deleted, and unknown slugs all return a single generic 404; the private API keeps enforcing ownership regardless of visibility.

- [ ] T021 [US3] In `PublicSnippetService.findBySlug` (`src/snippet/services/public-snippet.service.ts`), throw a single generic `NotFoundException('Snippet not found')` for `null` results (private, deleted, or unknown) — no case differentiation in status or message
- [ ] T022 [P] [US3] Extend `src/snippet/services/public-snippet.service.spec.ts`: private slug → `NotFoundException`; unknown slug → `NotFoundException`; deleted (repository returns null) → `NotFoundException`; all identical message
- [ ] T023 [P] [US3] Extend `src/snippet/public-snippet.controller.spec.ts`: `GET :slug` returns 404 for private/deleted/unknown slugs with the generic body and no leak of which case occurred
- [ ] T024 [P] [US3] Add/extend `src/snippet/snippet.controller.spec.ts` (or ownership guard spec) asserting a non-owner still receives 404 on `GET/PATCH/DELETE /api/v1/snippets/:id` even when the snippet is `public` (visibility does not grant private-API access)

**Independent test criteria (US3)**: Requests for a private, deleted, or unknown slug are indistinguishable (same 404); a non-owner cannot read/modify a public snippet through the authenticated API.

---

## Phase 6: [US4] Owner retrieves the share link end-to-end (Spec Req 6 — P3)

**Goal**: After publishing, the owner sees `shareSlug` on the snippet response so a share URL can be built.

- [ ] T025 [P] [US4] Extend `src/snippet/snippet.controller.spec.ts`: owner `GET /api/v1/snippets/:id` (and PATCH response) includes `shareSlug` once published and `null` before first publish
- [ ] T026 [P] [US4] If a serialization spec exists (`src/snippet/dto/snippet-response.dto.spec.ts`), assert `shareSlug` is serialized; otherwise cover it in the controller spec from T025

**Independent test criteria (US4)**: The owner-facing snippet response carries `shareSlug` after publish and `null` beforehand, enabling the frontend to construct the public URL.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T027 [P] Verify Swagger at `/api/v1/docs`: new `GET /api/v1/public/snippets/{slug}` appears without an auth requirement, and `shareSlug` shows on the owner `SnippetResponseDto`
- [ ] T028 [P] Confirm no sensitive data is logged for the public endpoint (visitor requests must not log owner-identifying data) — review `SnippetLoggingInterceptor` scope
- [ ] T029 Run full quality gate: `pnpm lint && pnpm typecheck && pnpm test`
- [ ] T030 Manual smoke test per quickstart.md: publish → open public URL unauthenticated → toggle private (expect 404) → toggle public (expect same slug works)

---

## Dependencies & Story Completion Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** must complete before any user story.
- **US1 (Phase 3)** and **US2 (Phase 4)** are both P1 and depend only on Phase 2. US2 can be built in parallel with US1 (different files: public controller/service/DTO vs. update service). They intersect only at `SnippetModule` registration (T007/T018).
- **US3 (Phase 5)** depends on US2 (extends `PublicSnippetService`/controller specs).
- **US4 (Phase 6)** depends on US1's `shareSlug` DTO field (T012).
- **Phase 7 (Polish)** depends on all user stories.

```
Setup → Foundational → ├─ US1 (P1) ─┐
                       └─ US2 (P1) ─┤→ US3 (P2)
                                    └→ US4 (P3) → Polish
```

---

## Parallel Execution Opportunities

- **Phase 2**: T005 + T006 (generator + its spec) run parallel to T003/T004 (entity/migration); T007 after T005.
- **US1**: T012 (DTO field) ∥ T013/T014 (service specs) once T008–T011 land.
- **US2**: T019 ∥ T020 after T015–T018.
- **US3**: T022 ∥ T023 ∥ T024.
- **US4**: T025 ∥ T026.
- **Polish**: T027 ∥ T028.

---

## Implementation Strategy

- **MVP scope**: Phase 1 + Phase 2 + **US1** + **US2** delivers the core value — an owner can publish a snippet and anyone can read it by link. This is independently demoable.
- **Increment 2**: US3 hardens access control and 404-no-leak semantics (security-critical; do before shipping publicly).
- **Increment 3**: US4 exposes the slug to the owner for UX; Polish finalizes docs/logging/quality gate.
