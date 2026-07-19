# Snippet Manager Constitution

## Project Vision

Snippet Manager is a portfolio-quality backend application designed to demonstrate professional software engineering practices through a secure, maintainable, and scalable code snippet management platform.

This constitution defines the engineering principles, architectural standards, and development workflow governing every feature implemented within the project. All specifications, plans, tasks, and implementations MUST comply with this constitution.

---

# I. MVP Scope First

The Product Requirements Document (PRD) is the authoritative source for defining the MVP scope.

Features MUST NOT be added solely because they are technically interesting or commonly found in similar products.

Every implementation MUST directly support an approved requirement from the PRD or an approved specification.

Scope expansion requires a new approved specification.

### Rationale

Maintaining a focused MVP reduces complexity, avoids feature creep, and ensures consistent delivery.

---

# II. Specification Before Implementation

Every feature MUST begin with an approved Specification.

The required development workflow is:

Specification
→ Clarification
→ Technical Plan
→ Tasks
→ Analysis (optional)
→ Implementation

Production code MUST NOT be written before a specification and implementation plan have been approved.

Specifications define WHAT is being built.

Plans define HOW it will be built.

---

# III. Feature-Oriented Modular Architecture

The backend SHALL follow a feature-first architecture.

Each feature owns its own:

- Module
- Controller
- Service
- DTOs
- Entities
- Repository layer
- Tests
- Documentation

Business logic MUST remain inside services or domain components.

Controllers MUST remain thin and act only as request coordinators.

Modules communicate only through explicit public contracts.

Cross-module coupling should be minimized.

---

# IV. Security by Default

Security is the default behavior.

Every protected resource MUST verify ownership before access.

Authentication is required unless an endpoint is explicitly public.

Authorization rules MUST be enforced at the service layer.

All external input MUST be validated.

Sensitive information MUST never be exposed through public endpoints.

Public endpoints should return only the minimum information required.

---

# V. Data Integrity First

Database design MUST prioritize correctness and maintainability over convenience.

Every entity MUST define:

- Primary keys
- Foreign keys
- Constraints
- Indexes
- Cascade behavior

Relationships MUST be explicitly modeled.

Data duplication should be avoided unless intentionally documented.

Schema decisions should support future scalability without unnecessary complexity.

---

# VI. Quality Before Completion

A feature is NOT considered complete until all of the following are satisfied:

- Implementation completed
- Validation implemented
- Error handling completed
- Tests added
- Documentation updated
- Acceptance criteria satisfied

Passing compilation alone does not constitute feature completion.

---

# VII. Portfolio-Quality Engineering

This project is intended to demonstrate professional backend engineering practices.

Engineering decisions SHOULD prioritize:

- Readability
- Maintainability
- Consistency
- Simplicity
- Scalability
- Clear API design

Short-term implementation speed MUST NOT compromise long-term code quality.

---

# Technical Decisions

The following architectural decisions supersede conflicting implementation details from the original PRD.

## Backend Framework

- NestJS 11

## Programming Language

- TypeScript

## Database

- PostgreSQL

## ORM

- TypeORM

## API Style

- REST API

## Authentication

- JWT Access Tokens
- Refresh Tokens
- HTTP-only Cookies

## Validation

- class-validator
- class-transformer

## API Documentation

- OpenAPI (Swagger)

## Module Organization

- Feature-first architecture

## Primary Keys

- UUID v4

## Testing

- Unit Tests
- Integration Tests

---

# Decision Authority

When conflicts occur, precedence SHALL be:

1. Constitution
2. Approved Specification
3. Approved Technical Plan
4. Tasks
5. Implementation

The Constitution is the highest engineering authority within this project.