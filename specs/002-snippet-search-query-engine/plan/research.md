# Research: Snippet Search & Query Engine

**Feature**: 002-snippet-search-query-engine
**Created**: 2026-07-19

---

## 1. TypeORM QueryBuilder for Faceted Search with ManyToMany Join

### Decision
Build a single `QueryBuilder` on the `Snippet` entity aliased `snippet`, `leftJoin('snippet.tags', 'tag')`, and compose conditions with `if (...) { qb.andWhere(...) }` per the AGENTS.md guidance.

### Rationale
- One query satisfies search + all filters + sort + pagination.
- `leftJoin` is required so tag-name search and tag filtering can reference `tag.name` without dropping snippets that have no tags (search still works because `tag.name ILIKE` is OR-ed with other fields).
- `if`-guarded `andWhere` keeps the builder readable and avoids `switch`/string concatenation.

### Implementation Sketch

```ts
const qb = repo.createQueryBuilder('snippet').leftJoin('snippet.tags', 'tag');
qb.andWhere('snippet.ownerId = :ownerId', { ownerId });

if (search) {
  search.split(/\s+/).filter(Boolean).forEach((tok, i) => {
    const p = `s${i}`;
    qb.andWhere(
      `(snippet.title ILIKE :${p} OR snippet.description ILIKE :${p}
        OR snippet.language ILIKE :${p} OR tag.name ILIKE :${p})`,
      { [p]: `%${tok}%` },
    );
  });
}
if (language?.length) {
  qb.andWhere('LOWER(snippet.language) IN (:...langs)', {
    langs: language.map((l) => l.toLowerCase()),
  });
}
if (tags?.length) {
  qb.andWhere('tag.name ILIKE ANY(:tagNames)', { tagNames: tags });
}
if (visibility !== 'all') qb.andWhere('snippet.visibility = :v', { v: visibility });
if (favoritesOnly) qb.andWhere('snippet.favorite = TRUE');
qb.orderBy(`snippet.${sortBy}`, sortOrder);
qb.skip((page - 1) * limit).take(limit);
```

### Alternatives Considered
- **Separate search microservice / Elasticsearch**: Rejected — overengineering, violates Constitution I (MVP scope) and the spec's "no new infrastructure" constraint.
- **tsvector / GIN full-text index**: Deferred — `ILIKE` satisfies PRD "partial matching" for MVP; a trigram/GIN index may be added later for scale without changing the query contract.
- **`findAndCount` with `relations`**: Rejected — `findAndCount` cannot express OR-ed tag conditions or distinct counts cleanly; `QueryBuilder` is required.

---

## 2. Distinct Count with Joins

### Decision
Compute `total` from a **distinct** count of snippet ids so the tag join does not inflate the row count.

### Rationale
When a snippet has N tags and a tag filter matches, the joined result has N rows for that snippet; a naive `getCount()` would over-count. Using `qb.distinct(true)` (or counting `DISTINCT snippet.id`) keeps `meta.total` and `meta.totalPages` correct.

### Implementation
```ts
const total = await qb.getCount();   // with distinct applied to id
const data = await qb.distinct(true).getMany();
```

### Alternatives Considered
- **Subquery for ids then count**: More complex; `distinct(true)` on `getCount()` is sufficient and cleaner.

---

## 3. Case-Insensitive Matching in PostgreSQL via TypeORM

### Decision
- Search (free text): `ILIKE` with `%token%` wrapping — partial, case-insensitive.
- Language filter: `LOWER(snippet.language) IN (:...langs)` with lowercased inputs — exact, case-insensitive.
- Tag filter: `tag.name ILIKE ANY(:tagNames)` — case-insensitive, exact-ish (no wildcards) per clarified OR semantics.

### Rationale
- `ILIKE` is PostgreSQL-native, case-insensitive, and needs no function index for MVP correctness.
- Exact `IN` for language matches the clarified decision and is index-friendly on `language`.
- All values are passed as bound parameters, so no SQL injection surface.

### Alternatives Considered
- **`LOWER(...)` + `LIKE`**: Works on any DB but more verbose; `ILIKE` is PostgreSQL-appropriate (project DB is PostgreSQL).
- **`citext` column type**: Requires schema migration; unnecessary for MVP.

---

## 4. Query Parameter Validation & Transformation

### Decision
Use `class-validator` + `class-transformer` in `FindSnippetsQueryDto`:
- `page`/`limit`: `@Transform(Number)` + `@IsInt()` + `@Min`/`@Max(100)`.
- `sortBy`/`sortOrder`/`visibility`: `@IsIn([...])` for strict enum validation (HTTP 400 on bad value).
- `favoritesOnly`: `@Transform(v => v === 'true' || v === true)` + `@IsBoolean()`.
- `language`/`tags`: `@Transform(parseMulti)` → string array; `@IsArray()` + `@IsString({ each: true })`.
- `search`: optional `@IsString()` trimmed; empty/whitespace normalized to skipped.

### Rationale
Leverages the existing global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) so invalid input returns the project-standard 400 structure automatically. No custom exception filter needed.

### Alternatives Considered
- **Manual parsing in controller**: Rejected — duplicates validation, breaks consistency with Constitution IV.

---

## 5. SQL Injection Safety

### Decision
All dynamic values are bound via `QueryBuilder` parameter objects (`:name`), never via template-string concatenation. `sortBy`/`sortOrder` are restricted to an `@IsIn` allowlist before being interpolated into `orderBy` (the only place a raw identifier is used).

### Rationale
Parameter binding neutralizes injection; the enum allowlist prevents column/order injection through `orderBy`.

### Alternatives Considered
- **String-built ORDER BY**: Rejected — injection risk; enum allowlist is the safe pattern.
