# Data Model: Authenticated Snippet CRUD

**Feature**: 001-snippet-management
**Created**: 2026-07-18

---

## Entities

### Snippet

Primary entity representing a code snippet owned by a user.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, default uuid_generate_v4() | System-generated identifier |
| title | VARCHAR(255) | NOT NULL | Short descriptive name |
| description | TEXT | NULLABLE | Optional detailed explanation |
| sourceCode | TEXT | NOT NULL | The code content |
| language | VARCHAR(100) | NULLABLE | Programming language from supported list |
| visibility | ENUM('public', 'private') | NOT NULL, DEFAULT 'private' | Access control state |
| favorite | BOOLEAN | NOT NULL, DEFAULT false | User's favorite flag |
| ownerId | UUID | FK → user.id, NOT NULL | Owner reference |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last modification timestamp |

**Indexes**:
- `IDX_snippet_owner` on `ownerId` (for user's snippet queries)
- `IDX_snippet_created` on `createdAt` (for default ordering)

**Relationships**:
- Many-to-Many with Tag (owning side)
- Many-to-One with User (via ownerId)

---

### Tag

Lightweight entity for snippet categorization.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, default uuid_generate_v4() | System-generated identifier |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Tag label |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation timestamp |

**Indexes**:
- `IDX_tag_name` UNIQUE on `name` (for deduplication)

**Relationships**:
- Many-to-Many with Snippet (inverse side)

---

### Junction Table: snippet_tags

Automatically created by TypeORM `@JoinTable`.

| Column | Type | References |
|--------|------|------------|
| snippetId | UUID | snippet.id |
| tagId | UUID | tag.id |

**Constraints**:
- Primary key on (snippetId, tagId)
- Cascade delete on snippetId (removing snippet removes associations)
- No cascade on tagId (tag persists after snippet deletion)

---

## Relationships Diagram

```
┌─────────────┐       ┌──────────────┐       ┌─────────────┐
│    User     │       │   Snippet    │       │     Tag     │
├─────────────┤       ├──────────────┤       ├─────────────┤
│ id (PK)     │◄──┐   │ id (PK)      │   ┌──►│ id (PK)     │
│ email       │   │   │ title        │   │   │ name        │
│ ...         │   └───│ ownerId (FK) │   │   │ createdAt   │
└─────────────┘       │ sourceCode   │   │   └─────────────┘
                      │ language     │   │
                      │ visibility   │   │
                      │ favorite     │   │
                      │ createdAt    │   │
                      │ updatedAt    │   │
                      └──────────────┘   │
                             │           │
                             └───────────┘
                        snippet_tags (junction)
```

---

## Validation Rules

### Snippet Creation

| Field | Rule | Error Message |
|-------|------|---------------|
| title | Required, not empty | "Title must not be empty" |
| sourceCode | Required, not empty | "Source code must not be empty" |
| language | Optional, must be from supported list | "Language is not supported" |
| visibility | Optional, enum value | "Visibility must be 'public' or 'private'" |
| tags | Optional, array of strings | "Tags must be an array of strings" |

### Snippet Update

| Field | Rule | Error Message |
|-------|------|---------------|
| title | If provided, not empty | "Title must not be empty" |
| sourceCode | If provided, not empty | "Source code must not be empty" |
| language | Optional, must be from supported list | "Language is not supported" |
| visibility | Optional, enum value | "Visibility must be 'public' or 'private'" |
| tags | Optional, array of strings | "Tags must be an array of strings" |

---

## State Transitions

### Snippet Visibility

```
Private (default) ←→ Public
```

- User can toggle visibility at any time
- No approval workflow
- No state history tracking (MVP)

### Favorite Status

```
false (default) ←→ true
```

- User can toggle favorite at any time
- No cascading effects

---

## Data Volume Assumptions

| Metric | Assumption | Notes |
|--------|------------|-------|
| Snippets per user | 1,000+ | Must not degrade performance |
| Tags per snippet | 10-20 | Reasonable categorization |
| Total tags | 10,000+ | Deduplicated across users |
| Concurrent users | 100+ | Portfolio project scale |

---

## Migration Strategy

1. Create `tag` table
2. Create `snippet` table with FK to `user`
3. Create `snippet_tags` junction table
4. Add indexes for query performance

TypeORM synchronize is disabled (per AGENTS.md), so migrations must be generated and run explicitly.
