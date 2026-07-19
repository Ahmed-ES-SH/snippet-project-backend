# Tasks: Authenticated Snippet CRUD

**Feature**: 001-snippet-management
**Created**: 2026-07-18
**Total Tasks**: 24

---

## Phase 1: Setup

Project initialization and directory structure.

- [X] T001 Create snippet module directory structure in src/snippet/
- [X] T002 Create snippet/dto/ directory for data transfer objects
- [X] T003 Create snippet/entities/ directory for TypeORM entities
- [X] T004 Create snippet/services/ directory for business logic services
- [X] T005 Create snippet/guards/ directory for authorization guards
- [X] T006 Create snippet/interceptors/ directory for logging interceptors

---

## Phase 2: Foundational

Core entities and DTOs required by all user stories.

- [X] T007 [P] Create Tag entity in src/snippet/entities/tag.entity.ts
- [X] T008 [P] Create Snippet entity in src/snippet/entities/snippet.entity.ts
- [X] T009 [P] Create CreateSnippetDto in src/snippet/dto/create-snippet.dto.ts
- [X] T010 [P] Create UpdateSnippetDto in src/snippet/dto/update-snippet.dto.ts
- [X] T011 [P] Create SnippetResponseDto in src/snippet/dto/snippet-response.dto.ts

---

## Phase 3: US1 - Snippet Creation

**Goal**: Authenticated users can create new code snippets with optional tags.

**Independent Test Criteria**:
- POST /api/v1/snippets returns 201 with created snippet
- Tags are created if they don't exist
- Default visibility is private
- Default favorite is false

- [X] T012 [US1] Create CreateSnippetService in src/snippet/services/create-snippet.service.ts
- [X] T013 [US1] Implement tag resolution logic in CreateSnippetService
- [X] T014 [US1] Create SnippetModule in src/snippet/snippet.module.ts
- [X] T015 [US1] Register SnippetModule in AppModule at src/app.module.ts

---

## Phase 4: US2 - Snippet Retrieval

**Goal**: Users can view their own snippets individually or as a list.

**Independent Test Criteria**:
- GET /api/v1/snippets returns 200 with user's snippets
- GET /api/v1/snippets/:id returns 200 with single snippet
- Returns 404 for non-existent or inaccessible snippets
- Response includes all fields including tags

- [X] T016 [US2] Create FindSnippetService in src/snippet/services/find-snippet.service.ts
- [X] T017 [US2] Implement findOne with ownership check in FindSnippetService
- [X] T018 [US2] Implement findAll for user's snippets in FindSnippetService

---

## Phase 5: US3 - Snippet Update

**Goal**: Users can modify their existing snippets and associated tags.

**Independent Test Criteria**:
- PATCH /api/v1/snippets/:id returns 200 with updated snippet
- Tags are created if they don't exist during update
- Removed tags don't delete the tag record
- Validates fields when provided

- [X] T019 [US3] Create UpdateSnippetService in src/snippet/services/update-snippet.service.ts
- [X] T020 [US3] Implement partial update with tag resolution in UpdateSnippetService

---

## Phase 6: US4 - Snippet Deletion

**Goal**: Users can permanently remove their snippets.

**Independent Test Criteria**:
- DELETE /api/v1/snippets/:id returns 200 with success message
- Snippet is no longer accessible after deletion
- Tag associations are removed (tags persist)

- [X] T021 [US4] Create DeleteSnippetService in src/snippet/services/delete-snippet.service.ts
- [X] T022 [US4] Implement deletion with cascade tag cleanup in DeleteSnippetService

---

## Phase 7: US5 - Ownership Enforcement

**Goal**: Users can only access and manage their own snippets.

**Independent Test Criteria**:
- All protected operations verify ownership
- Returns 404 for non-existent or inaccessible snippets
- Visibility does not grant edit/delete access

- [X] T023 [US5] Create SnippetOwnershipGuard in src/snippet/guards/snippet-ownership.guard.ts

---

## Phase 8: US6 - Error Handling

**Goal**: The system communicates errors using structured responses.

**Independent Test Criteria**:
- Validation errors return 400 with errors array
- Not found returns 404 with message
- Server errors return 500 with generic message

- [X] T024 [US6] Create AllExceptionsFilter in src/common/filters/all-exceptions.filter.ts (if not exists)

---

## Phase 9: US7 - Observability

**Goal**: The system logs significant operations and error conditions.

**Independent Test Criteria**:
- Create, update, delete operations are logged
- Errors are logged with context
- Sensitive data is not logged

- [X] T025 [US7] Create SnippetLoggingInterceptor in src/snippet/interceptors/snippet-logging.interceptor.ts

---

## Phase 10: Controller & Integration

Wire up services to HTTP endpoints.

- [X] T026 Create SnippetController in src/snippet/snippet.controller.ts
- [X] T027 Implement POST /snippets endpoint in SnippetController
- [X] T028 Implement GET /snippets endpoint in SnippetController
- [X] T029 Implement GET /snippets/:id endpoint in SnippetController
- [X] T030 Implement PATCH /snippets/:id endpoint in SnippetController
- [X] T031 Implement DELETE /snippets/:id endpoint in SnippetController
- [X] T032 Apply JwtAuthGuard to all SnippetController routes
- [X] T033 Apply SnippetLoggingInterceptor to SnippetController

---

## Phase 11: Polish

Final touches and documentation.

- [X] T034 Update Swagger documentation for snippet endpoints
- [X] T035 Verify all acceptance criteria from specification

---

## Dependencies

```
Phase 1 (Setup)
    ↓
Phase 2 (Foundational: Entities, DTOs)
    ↓
┌───────────┬───────────┬───────────┬───────────┐
Phase 3    Phase 4    Phase 5    Phase 6
(US1)      (US2)      (US3)      (US4)
Create     Retrieve   Update     Delete
    └───────────┴───────────┴───────────┘
                    ↓
              Phase 7 (US5: Ownership)
                    ↓
              Phase 8 (US6: Errors)
                    ↓
              Phase 9 (US7: Logging)
                    ↓
              Phase 10 (Controller)
                    ↓
              Phase 11 (Polish)
```

---

## Parallel Execution Examples

**Phase 2 (Foundational)**: T007, T008, T009, T010, T011 can run in parallel (different files, no dependencies)

**Phases 3-6 (CRUD Services)**: After Phase 2 completes, these can run in parallel:
- T012-T015 (Create)
- T016-T018 (Retrieve)
- T019-T020 (Update)
- T021-T022 (Delete)

---

## Implementation Strategy

**MVP Scope**: Phases 1-10 deliver the complete feature.

**Incremental Delivery**:
1. After Phase 6: Basic CRUD functional (create, read, update, delete)
2. After Phase 9: Full feature with ownership, errors, logging
3. After Phase 10: HTTP endpoints available
4. After Phase 11: Production-ready

**Suggested Order**: Follow phases sequentially for predictable progress. Parallel execution is possible in Phases 2 and 3-6 but requires careful coordination.
