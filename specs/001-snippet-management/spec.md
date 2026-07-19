# Authenticated Snippet CRUD Specification

**Status**: Draft
**Created**: 2026-07-18
**Last Updated**: 2026-07-18

---

## Overview

This feature provides authenticated users with the ability to create, read, update, and delete their own code snippets. Each snippet contains a title, source code, and optional metadata including description, programming language, visibility status, favorite status, and tags. The system enforces ownership for all protected operations.

This is the first vertical slice of the MVP — a complete, independently implementable feature that establishes the foundational data model and CRUD operations.

---

## User Scenarios & Testing

### Primary User Scenario

1. Authenticated user creates a new snippet with title and source code
2. User views their snippet to verify content
3. User updates the snippet with corrections or additional metadata
4. User deletes a snippet they no longer need

### Alternate Scenarios

- **User creates snippet with tags**: User adds one or more tags during creation
- **User creates snippet with all optional fields**: User provides description, language, visibility, and favorite status
- **User updates only specific fields**: User modifies title without affecting other fields
- **User attempts to access another user's snippet**: System denies access without revealing the resource exists

### Testing Scenarios

- Verify user can create a snippet with required fields only
- Verify user can create a snippet with all fields including tags
- Verify user can retrieve a single snippet by identifier
- Verify user can list their own snippets
- Verify user can update snippet fields and tags
- Verify user can delete a snippet
- Verify user receives same error for non-existent and inaccessible snippets
- Verify validation errors are returned for invalid input
- Verify tags are created and associated during snippet creation/update

---

## Functional Requirements

### Requirement 1: Snippet Creation

**Description**: Authenticated users can create new code snippets with optional tags.
**Priority**: Must

#### Acceptance Criteria

- [ ] User can create a snippet with title and source code (required fields)
- [ ] User can optionally provide description, language, visibility, favorite status, and tags
- [ ] Snippet is associated with the authenticated user as owner
- [ ] System validates title is not empty and source code is not empty
- [ ] System returns the created snippet with generated identifier
- [ ] Default visibility is private if not specified
- [ ] Default favorite status is false if not specified
- [ ] Tags provided during creation are created if they do not exist and associated with the snippet

### Requirement 2: Snippet Retrieval

**Description**: Users can view their own snippets.
**Priority**: Must

#### Acceptance Criteria

- [ ] User can retrieve a single snippet by identifier
- [ ] User can retrieve a list of all their snippets
- [ ] Returned snippets include all stored fields including associated tags
- [ ] System returns a single error for non-existent or inaccessible snippets

### Requirement 3: Snippet Update

**Description**: Users can modify their existing snippets and associated tags.
**Priority**: Must

#### Acceptance Criteria

- [ ] User can update title, description, source code, language, visibility, favorite status, and tags
- [ ] User can update individual fields without affecting others
- [ ] System validates updated fields (title not empty, code not empty)
- [ ] System returns the updated snippet with current timestamp
- [ ] Tags provided during update are created if they do not exist and associated with the snippet
- [ ] Removing tags from a snippet does not delete the tag record

### Requirement 4: Snippet Deletion

**Description**: Users can permanently remove their snippets.
**Priority**: Must

#### Acceptance Criteria

- [ ] User can delete a snippet by identifier
- [ ] Deletion removes the snippet and all associated tag relationships
- [ ] System returns success confirmation after deletion
- [ ] Deleted snippet is no longer accessible

### Requirement 5: Ownership Enforcement

**Description**: Users can only access and manage their own snippets.
**Priority**: Must

#### Acceptance Criteria

- [ ] All protected operations verify snippet ownership before execution
- [ ] System returns a single error for non-existent or inaccessible snippets
- [ ] Visibility status does not grant edit/delete access to other users

### Requirement 6: Error Handling

**Description**: The system communicates errors using structured responses.
**Priority**: Must

#### Acceptance Criteria

- [ ] Validation errors return HTTP 400 with structured body
- [ ] Error response includes `message` field with human-readable description
- [ ] Error response includes `errors` array with field-specific validation details
- [ ] Each field error includes `field` name and `message`
- [ ] Non-existent or inaccessible resources return HTTP 404 with error message
- [ ] Server errors return HTTP 500 with generic message (no internal details)

### Requirement 7: Observability

**Description**: The system logs significant operations and error conditions.
**Priority**: Should

#### Acceptance Criteria

- [ ] Snippet creation, update, and deletion operations are logged with user identifier and timestamp
- [ ] Error conditions are logged with error details and context
- [ ] Sensitive data is never included in logs

---

## Success Criteria

- Users can complete any CRUD operation successfully
- System prevents unauthorized access without revealing resource existence
- All validation errors return clear, actionable feedback
- Operations complete without exposing internal system details

---

## Key Entities

### Snippet

- **Identifier**: Unique system-generated identifier
- **Title**: Short descriptive name (required)
- **Description**: Optional detailed explanation
- **Source Code**: The code content (required)
- **Programming Language**: Language of the code from a supported list (optional)
- **Visibility**: Public or Private (default: Private)
- **Favorite**: Boolean flag (default: false)
- **Owner**: Reference to the user who created the snippet
- **Tags**: Collection of associated tags
- **Created At**: Timestamp of creation
- **Updated At**: Timestamp of last modification

### Tag

- **Identifier**: Unique system-generated identifier
- **Name**: Text label for the tag
- **Created At**: Timestamp of creation

---

## Clarifications

### Session 2026-07-18

- Q: How should validation errors and edge-case failures be communicated? → A: Structured errors with field-level validation details
- Q: Should snippets have explicit lifecycle states beyond visibility? → A: No lifecycle states - visibility (Public/Private) is sufficient
- Q: Should the snippet API enforce rate limits per user? → A: No rate limiting for MVP
- Q: What observability capabilities are required for this feature? → A: Logging for significant operations and error conditions
- Q: How should concurrent edits to the same snippet be handled? → A: Last-write-wins (no conflict detection)
- Q: Should unauthorized access return 403 or 404? → A: HTTP 404 to prevent resource enumeration

---

## Assumptions

- Users are already authenticated before accessing snippet operations
- Programming languages come from a predefined supported list
- Snippet ownership is determined at creation time and cannot be transferred
- Visibility status (Public/Private) is the only access control state
- Concurrent edits use last-write-wins strategy

---

## Dependencies

- Authentication system
- User management system
- Database infrastructure

---

## Out of Scope

- Search and filtering
- Sorting and pagination
- Public sharing
- Dashboard and analytics
- Tag management endpoints
- Tag listing or discovery
- Tag autocomplete
- Snippet versioning or history
- Collaborative editing
- Import/export functionality
