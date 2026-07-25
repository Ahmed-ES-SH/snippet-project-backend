# Quickstart: Public Snippet Sharing

**Feature**: 004-public-snippet-sharing
**Created**: 2026-07-19

> Practical, ordered steps to implement the feature, mirroring `IMPL_PLAN.md` Phase 2. Run lint/typecheck/tests after each milestone.

---

## Milestone A — Schema

1. **Entity** (`src/snippet/entities/snippet.entity.ts`): add
   ```ts
   @Index('uq_snippet_share_slug', { unique: true })
   @Column({ type: 'varchar', length: 10, nullable: true })
   shareSlug: string | null;
   ```
2. **Migration** (`src/database/migrations/<timestamp>-AddShareSlug.ts`): `ADD COLUMN share_slug varchar(10) NULL` + unique index `uq_snippet_share_slug`. Keep nullable so existing rows are unaffected.

## Milestone B — Slug generator

3. **`src/snippet/share-slug.generator.ts`**: a `@Injectable()` provider exposing `generate(): string` using `crypto.randomBytes` → base62, lowercase, length 10. Unit test: length + URL-safe charset + (near-certain) uniqueness across many calls.

## Milestone C — Publish logic

4. **`UpdateSnippetService`** (`src/snippet/services/update-snippet.service.ts`): inside the existing `dataSource.transaction`:
   - Detect `updateData.visibility === SnippetVisibilityEnum.PUBLIC && snippet.shareSlug === null`.
   - Loop (≤5): `slug = generator.generate()`; `snippet.shareSlug = slug`; `await manager.save(snippet)`; on unique-violation (`23505`) continue; after exhaustion rethrow (→ 500).
   - If `visibility` is `private` or already `public` with a slug, leave `shareSlug` untouched.
5. Unit tests (`update-snippet.service.spec.ts`): publish generates slug; already-public is idempotent; unpublish retains; re-publish reuses.

## Milestone D — Public read surface

6. **`PublicSnippetResponseDto`** (`src/snippet/dto/public-snippet-response.dto.ts`): fields `shareSlug, title, description, language, sourceCode, tags: string[], createdAt`.
7. **`PublicSnippetService`** (`src/snippet/services/public-snippet.service.ts`): `findBySlug(slug)` → repository `findOne({ where: { shareSlug: slug, visibility: 'public' }, relations: { tags: true } })`; `null` → `NotFoundException`. Map to DTO (tags → names).
8. **`PublicSnippetController`** (`src/snippet/public-snippet.controller.ts`):
   ```ts
   @ApiTags('Public Snippets')
   @Public()
   @Controller('public/snippets')
   export class PublicSnippetController {
     @Get(':slug')
     async findBySlug(@Param('slug') slug: string): Promise<PublicSnippetResponseDto> {
       return this.publicSnippetService.findBySlug(slug);
     }
   }
   ```
9. Register `PublicSnippetController`, `PublicSnippetService`, `ShareSlugGenerator` in `SnippetModule`.
10. Unit + (optional) integration tests: `200` for public slug; `404` for private/deleted/unknown; no auth header required.

## Milestone E — Owner visibility of shareSlug

11. **`SnippetResponseDto`** (`src/snippet/dto/snippet-response.dto.ts`): add `@ApiPropertyOptional() shareSlug?: string | null`.
12. Update `snippet.controller.spec.ts` / `snippet-response.dto.spec.ts` to assert `shareSlug` appears after publish and is `null` before.

## Milestone F — Verify

13. `pnpm lint && pnpm typecheck && pnpm test`.
14. Open Swagger at `/docs`: confirm the new `GET /api/v1/public/snippets/{slug}` (no auth) and `shareSlug` on the owner response.
15. Manual: publish a snippet → copy slug → open public URL in an incognito/non-auth context → confirm read works; toggle private → confirm 404; toggle public → confirm same slug works.

---

## Acceptance Criteria Map

| Spec requirement | Where verified |
|------------------|----------------|
| Stable slug generated once | Milestone C / tests |
| Preserved across toggles | Milestone C / tests |
| Public read, no auth | Milestone D / tests |
| 404 for private/deleted/unknown | Milestone D / tests |
| Owner identity hidden | `PublicSnippetResponseDto` shape |
| Ownership on private API unchanged | existing guards (no change) |
| Uniqueness + collision handling | Milestone B/C / tests |
