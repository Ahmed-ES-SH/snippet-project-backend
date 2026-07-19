# Snippet Manager Backend - Project Summary

**Generated**: July 19, 2026  
**Project**: Snippet Manager Backend  
**Status**: Backend Phase 1 Complete, Frontend Not Started

---

## Overview

Snippet Manager is a developer-focused platform for storing, organizing, searching, and sharing reusable code snippets. This backend provides a REST API built with NestJS, TypeORM, and PostgreSQL.

---

## Architecture & Stack

### Backend
- **Framework**: NestJS 11
- **Language**: TypeScript
- **ORM**: TypeORM
- **Database**: PostgreSQL
- **Authentication**: JWT with refresh token rotation (httpOnly cookies)
- **Validation**: class-validator + class-transformer
- **API Style**: REST with global prefix `/api/v1`
- **Documentation**: Swagger at `/api/v1/docs`

### Project Structure
```
src/
├── auth/          # Authentication & authorization
├── user/          # User management
├── snippet/       # Core snippet CRUD & tags
├── session/       # Session/refresh token management
├── mail/          # Email services
├── common/        # Shared DTOs, filters, decorators
├── database/      # Migrations & data source
└── main.ts        # Application bootstrap
```

---

## Implemented Features

### ✅ Authentication Module (`src/auth/`)
- **Registration**: Email/password registration with validation
- **Login**: Credential authentication with rate limiting (5 attempts/min)
- **Logout**: Session invalidation and cookie clearing
- **Token Refresh**: Refresh token rotation with old session deletion
- **Current User**: `GET /auth/me` endpoint
- **Password Reset**: Forgot password flow with email tokens
- **Email Verification**: Email verification flow
- **OAuth**: GitHub and Google OAuth integration
- **CSRF Protection**: CSRF token generation and validation
- **Guards**: JwtAuthGuard, RolesGuard, CsrfGuard

### ✅ User Module (`src/user/`)
- **CRUD Operations**: Create, read, update, soft delete users
- **Filtering**: Search, email, status, date range filters
- **Pagination**: Paginated user listing
- **OAuth Support**: Google/GitHub provider linking

### ✅ Snippet Module (`src/snippet/`)
- **CRUD Operations**: Create, read, update, delete snippets
- **Ownership Enforcement**: SnippetOwnershipGuard verifies owner
- **Tags**: Many-to-many relationship with Tag entity
- **Visibility**: Public/Private enum with default PRIVATE
- **Favorites**: Boolean toggle for favorite status
- **Logging**: SnippetLoggingInterceptor for operations

### ✅ Session Module (`src/session/`)
- **Refresh Token Storage**: Hashed refresh tokens in database
- **Session Management**: Create, find, delete sessions
- **User Session Tracking**: Find/delete all user sessions

### ✅ Common Module (`src/common/`)
- **Shared DTOs**: UserResponseDto, UsersResponseDto, etc.
- **Exception Filters**: Global error handling

### ✅ Mail Module (`src/mail/`)
- **Email Service**: Nodemailer integration
- **Templates**: Email templates for verification, password reset

---

## API Endpoints

### Auth (`/api/v1/auth/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/csrf` | Generate CSRF token |
| POST | `/register` | Register new user |
| POST | `/login` | User login |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | User logout |
| GET | `/me` | Get current user |
| POST | `/forgot-password` | Request password reset |
| POST | `/reset-password` | Reset password with token |
| POST | `/verify-email` | Verify email address |
| GET | `/github` | GitHub OAuth login |
| GET | `/github/callback` | GitHub OAuth callback |
| GET | `/google` | Google OAuth login |
| GET | `/google/callback` | Google OAuth callback |

### Users (`/api/v1/user/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Create user |
| GET | `/` | List users (paginated, filtered) |
| GET | `/:id` | Get user by ID |
| PATCH | `/:id` | Update user |
| DELETE | `/:id` | Soft delete user |

### Snippets (`/api/v1/snippets/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Create snippet |
| GET | `/` | List user snippets |
| GET | `/:id` | Get snippet by ID |
| PATCH | `/:id` | Update snippet |
| DELETE | `/:id` | Delete snippet |

---

## Data Model

### User Entity
- **id**: UUID (primary key)
- **name**: String (2-80 chars)
- **email**: String (unique, lowercase)
- **password**: String (hashed, not exposed)
- **avatarUrl**: String (optional)
- **googleId**: String (optional)
- **githubId**: String (optional)
- **emailVerified**: Boolean
- **isActive**: Boolean
- **createdAt/updatedAt**: Timestamps
- **deletedAt**: Soft delete timestamp

### Snippet Entity
- **id**: UUID (primary key)
- **title**: String (max 255 chars)
- **description**: Text (optional)
- **sourceCode**: Text (required)
- **language**: String (optional, max 100 chars)
- **visibility**: Enum (PRIVATE/PUBLIC, default PRIVATE)
- **favorite**: Boolean (default false)
- **ownerId**: UUID (foreign key → User)
- **tags**: Many-to-many with Tag
- **createdAt/updatedAt**: Timestamps

### Tag Entity
- **id**: UUID (primary key)
- **name**: String (unique, max 100 chars)
- **createdAt**: Timestamp

### Session Entity
- **id**: UUID (primary key)
- **refreshToken**: String (hashed)
- **user**: Many-to-one with User
- **expiresAt**: Timestamp
- **createdAt**: Timestamp

---

## Progress Assessment

### Backend Progress: **85% Complete**

| Feature | Status | Notes |
|---------|--------|-------|
| Authentication | ✅ Complete | JWT, OAuth, password reset, email verification |
| User Management | ✅ Complete | CRUD, filtering, pagination |
| Snippet CRUD | ✅ Complete | Create, read, update, delete with ownership |
| Tags | ✅ Complete | Many-to-many relationship |
| Session Management | ✅ Complete | Refresh token storage |
| Email Service | ✅ Complete | Nodemailer integration |
| Swagger Documentation | ✅ Complete | Full API documentation |
| Error Handling | ✅ Complete | Global exception filters |
| Validation | ✅ Complete | DTO validation with class-validator |
| Database Migrations | ✅ Complete | TypeORM migrations |
| Unit Tests | ⚠️ Partial | Some spec files exist, coverage unknown |
| Integration Tests | ❌ Not Started | No integration test suite |
| Search & Filtering | ❌ Not Started | PRD requires search across title, description, language, tags |
| Pagination | ⚠️ Partial | User module has pagination, snippets need it |
| Public Sharing | ❌ Not Started | PRD requires shareable public links |
| Dashboard | ❌ Not Started | PRD requires stats and activity feed |
| Frontend | ❌ Not Started | Next.js frontend not implemented |

### Missing from PRD Requirements

1. **Search Functionality**: Debounced search across title, description, language, tag names
2. **Advanced Filtering**: Language, tag, visibility, favorites-only filters
3. **Sorting**: Newest, oldest, recently updated, title A-Z
4. **Pagination**: Snippet list pagination (user module has it)
5. **Public Sharing**: Shareable public URLs with slug generation
6. **Dashboard**: Stats cards, most-used languages/tags, recent activity
7. **Copy to Clipboard**: API endpoint support (frontend feature)
8. **Frontend Implementation**: Next.js app with Monaco editor, dark mode, responsive UI

### Deviations from PRD

1. **ORM**: Uses TypeORM instead of Prisma (as specified in PRD)
2. **Auth Model**: JWT with refresh tokens instead of pure session-based (similar concept)
3. **Field Names**: `sourceCode` vs `code`, `favorite` vs `isFavorite`, `ownerId` vs `userId`
4. **Extra Features**: OAuth, email verification, password reset, CSRF (beyond MVP scope)

---

## Estimated Overall Project Progress: **40%**

- **Backend**: 85% complete (missing search, filtering, pagination, public sharing, dashboard)
- **Frontend**: 0% complete (not started)
- **Testing**: 20% complete (basic specs exist, no integration tests)
- **Deployment**: 0% complete (no deployment configuration)

---

## Next Steps (Priority Order)

1. **Complete Backend Features**
   - Implement search functionality
   - Add advanced filtering and sorting
   - Add pagination to snippet endpoints
   - Implement public sharing with slug generation
   - Build dashboard statistics endpoints

2. **Testing**
   - Write comprehensive unit tests
   - Create integration test suite
   - Add end-to-end tests for critical flows

3. **Frontend Implementation**
   - Set up Next.js project with App Router
   - Implement authentication flows
   - Build snippet management UI with Monaco editor
   - Create dashboard and public sharing views
   - Apply design system (Solar theme)

4. **Deployment**
   - Configure Vercel (frontend), Render (backend), Neon (database)
   - Set up environment variables
   - Implement CI/CD pipeline

---

## Technical Notes

- **Global Prefix**: All endpoints under `/api/v1`
- **CORS**: Configured for `http://localhost:3000`
- **Validation**: Global ValidationPipe with whitelist and forbidNonWhitelisted
- **Swagger**: Available at `/api/v1/docs`
- **Port**: Defaults to 5000

---

## Conclusion

The backend has a solid foundation with authentication, user management, and core snippet CRUD implemented. The architecture follows NestJS best practices with modular design, proper validation, and comprehensive documentation. The main gaps are in the search/filtering features, public sharing, and the entire frontend implementation. With the backend at 85% completion, the project is well-positioned to move into the frontend phase while completing the remaining backend features.