# AGENTS.md

# Backend Development Guide

This document defines the current architecture and development rules for the backend project.

---

# Stack

- NestJS 11
- TypeScript
- PostgreSQL
- TypeORM
- JWT
- Passport
- Class Validator
- Class Transformer
- Nodemailer
- Swagger

---

# Architecture

```
src/
│
├── auth/
├── user/
├── common/
├── mail/
└── main.ts
```

Each module owns its own:

- controller
- service
- dto
- entity
- tests

Business logic should remain inside the module.

---

# Configuration

Global configuration lives inside AppModule.

Current global modules:

- ConfigModule
- TypeOrmModule
- MailerModule

JWT configuration belongs to AuthModule.

Never register JwtModule inside AppModule.

---

# Database

Database:

- PostgreSQL
- Remote database
- Connection string comes from DATABASE_URL

Configuration uses:

- TypeOrmModule.forRootAsync()
- ConfigService

Auto load entities is enabled.

Synchronization is disabled.

SSL:

```
rejectUnauthorized: false
```

---

# Mail

Mailer is configured globally.

Configuration uses:

- MailerModule.forRootAsync()

SMTP credentials come from .env

---

# Auth

Authentication module owns:

```
auth/

├── auth.controller.ts
├── auth.service.ts
├── auth.module.ts
│
├── decorators/
│
├── dto/
│
├── services/
│
└── strategies/
```

AuthService should stay thin.

It works only as a wrapper that delegates work to dedicated services.

Example:

- LoginService
- RegisterService
- TokenService
- OAuthService
- EmailVerificationService
- PasswordResetService
- SessionService

Avoid putting all business logic inside AuthService.

---

# User Module

Current structure:

```
user/

├── user.controller.ts
├── user.service.ts
├── user.module.ts
│
├── dto/
├── entities/
├── interfaces/
├── services/
└── *.spec.ts
```

Complex operations should live inside services/.

Example:

```
services/

FindAllUsersService
```

UserService delegates work to those services.

---

# DTO Rules

DTOs are responsible only for validation.

Business logic never belongs inside DTOs.

Current DTOs include:

- CreateUserDto
- UpdateUserDto
- FilterUsersDto

---

# Pagination

Use:

```
page
limit
```

Defaults:

```
page = 1
limit = 20
```

Maximum limit:

```
100
```

---

# Filtering

Current supported filters:

- search
- email
- isActive
- emailVerified
- createdFrom
- createdTo

---

# Sorting

Supported:

```
sortBy
sortOrder
```

Default:

```
createdAt DESC
```

---

# Query Building

Use QueryBuilder for complex queries.

Preferred pattern:

```
if (...) {
    query.andWhere(...)
}
```

Do not use switch for combining filters.

---

# API Response

Collection responses should return:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

Empty collections are valid.

Never throw 404 because no records exist.

---

# User Entity

Current entity supports:

- UUID primary key
- Local authentication
- Google OAuth
- GitHub OAuth
- Email verification
- Avatar
- Active users
- Soft delete

---

# Authorization

Authorization should use decorators.

Preferred usage:

```
@Roles('admin')
```

Combined with:

- JwtAuthGuard
- RolesGuard

The decorator should be reusable across the application.

---

# Repository Usage

Always inject repositories using:

```
@InjectRepository(Entity)
private readonly repository: Repository<Entity>
```

Never use:

```
Entity
```

instead of

```
Repository<Entity>
```

---

# Validation

Global ValidationPipe:

```
whitelist: true
forbidNonWhitelisted: true
```

---

# TypeScript

strictPropertyInitialization is disabled because TypeORM initializes entity properties.

Avoid using non-null assertion (`!`) for entity fields.

---

# Testing

Every module should contain:

- controller.spec.ts
- service.spec.ts

Tests use:

- @nestjs/testing
- jest

Repositories and dependent services should be mocked.

---

# Swagger

Swagger available at:

```
/docs
```

Global prefix:

```
/api/v1
```

---

# Code Style

Use section comments.

Example:

//////////////////////////////////////////////////////////
//////////////////// Section Name /////////////////////////
//////////////////////////////////////////////////////////

Keep files organized using those sections when appropriate.

---

# Principles

- Keep services small.
- Avoid overengineering.
- Prefer composition over large service classes.
- Keep controllers thin.
- Keep AuthService thin.
- Use dedicated services for business logic.
- Prefer readability over clever code.
- Do not introduce abstractions until there is a real need.

---

<!-- SPECKIT START -->
# Active Feature: Public Snippet Sharing

**Specification**: specs/004-public-snippet-sharing/spec.md
**Implementation Plan**: specs/004-public-snippet-sharing/plan/IMPL_PLAN.md
**Data Model**: specs/004-public-snippet-sharing/plan/data-model.md
**API Contracts**: specs/004-public-snippet-sharing/plan/contracts/snippet-public-api.md

## Quick Reference

- Composes with: `specs/001-snippet-management` (CRUD + ownership), `specs/002-snippet-search-query-engine`, `specs/003-snippet-pagination`
- Module: `src/snippet/`
- Entities: Snippet (adds nullable unique `shareSlug`), Tag (unchanged)
- Endpoints: `GET /api/v1/public/snippets/:slug` (unauthenticated, read-only public snippet by shareSlug); publish/unpublish via existing `PATCH /api/v1/snippets/:id` `visibility` field
- Authentication: Public endpoint uses `@Public()` (bypasses global `JwtAuthGuard`); private API requires JWT + ownership
- Ownership: Enforced at service layer (`ownerId` from JWT); public visibility grants no private-API access
<!-- SPECKIT END -->
