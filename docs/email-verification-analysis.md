# Email Verification — Analysis & Response Enhancement

## Table of Contents

1. [System Overview](#system-overview)
2. [Entity & State Machine](#entity--state-machine)
3. [Complete Flow](#complete-flow)
4. [All Possible Cases & Frontend Mapping](#all-possible-cases--frontend-mapping)
5. [Current Response Format (Before Enhancement)](#current-response-format-before-enhancement)
6. [Identified Gaps](#identified-gaps)
7. [Enhanced Response Format (After Enhancement)](#enhanced-response-format-after-enhancement)
8. [Implementation Details](#implementation-details)
9. [Frontend Integration Guide](#frontend-integration-guide)

---

## System Overview

The email verification system ensures that users who register via email/password confirm ownership of their email address before they can log in. OAuth users (Google/GitHub) are automatically verified.

### Key Files

| File | Purpose |
|------|---------|
| `src/auth/services/email-verification.service.ts` | Core verification logic |
| `src/auth/services/token.service.ts` | JWT generation & verification |
| `src/auth/services/register.service.ts` | User registration + sends verification email |
| `src/auth/services/login.service.ts` | Blocks unverified users at login |
| `src/auth/auth.controller.ts` | HTTP endpoints |
| `src/mail/mail.service.ts` | Email sending |
| `src/mail/templates/verify-email.ejs` | Email template |
| `src/user/entities/user.entity.ts` | User entity with `emailVerified` field |
| `src/common/filters/all-exceptions.filter.ts` | Global exception handler |

### Environment Variables

| Variable | Current Value | Purpose |
|----------|--------------|---------|
| `JWT_EMAIL_VERIFICATION_SECRET` | 64-char random string | Signs verification tokens |
| `JWT_EMAIL_VERIFICATION_EXPIRES_IN` | `1h` | Token time-to-live |
| `FRONTEND_URL` | `http://localhost:3000` | Base URL for verification links |

---

## Entity & State Machine

### User Entity Fields (relevant subset)

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `emailVerified` | `boolean` | `false` | Whether the email is verified |
| `emailVerifiedAt` | `timestamptz?` | `null` | Timestamp of verification |
| `isActive` | `boolean` | `true` | Whether the account is active |

### User States

| State | `emailVerified` | `emailVerifiedAt` | Scenario |
|-------|----------------|-------------------|----------|
| **Unverified** | `false` | `null` | User just registered via email/password |
| **Verified** | `true` | `Date` | User clicked verify link |
| **OAuth-native** | `true` | `Date` | User registered via Google/GitHub |
| **Deleted** | — | — | User soft-deleted (still in DB, `deletedAt` set) |

### State Transitions

```
Register ──► Unverified ──► VerifyEmail ──► Verified
                 │
                 ├──► ResendVerification (sends new email)
                 │
                 └──► Login ──► 409 Conflict "Email is not verified."

OAuth ──► Verified (bypasses verification entirely)
```

---

## Complete Flow

### 1. Registration (`POST /api/v1/auth/register`)

```
Frontend ──POST─► Backend ──► RegisterService.register()
                                  │
                                  ├── Check if email already exists
                                  │     └── Yes ──► 409 Conflict
                                  │
                                  ├── Create user (emailVerified: false)
                                  │
                                  └── EmailVerificationService.sendVerificationEmail()
                                        │
                                        ├── TokenService.generateEmailVerificationToken()
                                        │     └── JWT { sub: user.id, email: user.email }
                                        │          signed with JWT_EMAIL_VERIFICATION_SECRET
                                        │          expires: JWT_EMAIL_VERIFICATION_EXPIRES_IN (1h)
                                        │
                                        ├── Build verification URL:
                                        │     {FRONTEND_URL}/verify-email?token={JWT}&email={user.email}
                                        │
                                        └── MailService.sendVerificationEmail()
                                              └── Send HTML email via SMTP
```

### 2. Email Verification (`POST /api/v1/auth/verify-email`)

```
Frontend reads token from URL params
Frontend ──POST { token }──► Backend ──► EmailVerificationService.verifyEmail(token)
                                             │
                                             ├── TokenService.verifyEmailVerificationToken(token)
                                             │     └── verify JWT with JWT_EMAIL_VERIFICATION_SECRET
                                             │           ├── Valid ──► decode payload { sub, email }
                                             │           ├── Expired ──► throws TokenExpiredError ⚠️
                                             │           └── Invalid ──► throws JsonWebTokenError ⚠️
                                             │
                                             ├── UserService.findOne(payload.sub)
                                             │     ├── Found ──► continue
                                             │     └── Not found ──► 404 NotFoundException
                                             │
                                             ├── Check if already verified
                                             │     ├── Yes ──► return { message: 'Email already verified.' }
                                             │     └── No ──► continue
                                             │
                                             └── UserService.update(user.id, { emailVerified: true, emailVerifiedAt: new Date() })
                                                   └── return { message: 'Email verified successfully.' }
```

### 3. Resend Verification (`POST /api/v1/auth/resend-verification`)

```
Frontend ──POST { email }──► Backend ──► EmailVerificationService.resendVerificationEmail(email)
                                             │
                                             ├── UserService.findByEmail(email)
                                             │     ├── Found ──► continue
                                             │     └── Not found ──► 404 NotFoundException
                                             │
                                             ├── Check if already verified
                                             │     ├── Yes ──► 400 BadRequestException
                                             │     └── No ──► continue
                                             │
                                             └── sendVerificationEmail(user) (same as registration)
                                                   └── return { message: 'Verification email has been sent.' }
```

### 4. Login Block (`POST /api/v1/auth/login`)

```
LoginService.login()
     │
     ├── Validate credentials
     │     ├── Invalid ──► 401 Unauthorized
     │     └── Valid ──► continue
     │
     ├── Check isActive
     │     ├── False ──► 403 Forbidden
     │     └── True ──► continue
     │
     ├── Check emailVerified
     │     ├── False ──► 409 Conflict "Email is not verified."
     │     └── True ──► continue
     │
     └── Generate tokens, create session
```

---

## All Possible Cases & Frontend Mapping

### POST `/api/v1/auth/register`

| Scenario | HTTP Status | Message | `code` (enhanced) | Frontend Action |
|----------|------------|---------|-------------------|-----------------|
| **Success** | 201 | `Registration successful. Please verify your email.` | `REGISTRATION_SUCCESS` | Show success toast, redirect to "check your email" page |
| **Email already registered** | 409 | `Registration failed.` (with `error: 'Email is already registered.'`) | `EMAIL_ALREADY_EXISTS` | Show inline error on email field "This email is already registered" |
| **Validation error** | 400 | Array of validation errors | `VALIDATION_ERROR` | Show field-level errors from DTO validation |

### POST `/api/v1/auth/verify-email`

| Scenario | HTTP Status | Message | `code` (enhanced) | Frontend Action |
|----------|------------|---------|-------------------|-----------------|
| **Success (first time)** | 200 | `Email verified successfully.` | `VERIFY_EMAIL_SUCCESS` | Show success, redirect to login page with success param |
| **Already verified** | 200 | `Email already verified.` | `EMAIL_ALREADY_VERIFIED` | Show "already verified", redirect to login |
| **Token expired** | 400 | `Verification token has expired.` | `EXPIRED_VERIFICATION_TOKEN` | Show "link expired" with "resend" button |
| **Token invalid/malformed** | 400 | `Invalid verification token.` | `INVALID_VERIFICATION_TOKEN` | Show "invalid link", suggest resend |
| **User not found** | 404 | `User not found.` | `USER_NOT_FOUND` | Show "account not found", offer to register |
| **Validation error** | 400 | Array of validation errors | `VALIDATION_ERROR` | Show validation message |
| **Token missing/empty** | 400 | Token must be a string, min 1 char | `VALIDATION_ERROR` | Show "invalid verification link" |

### POST `/api/v1/auth/resend-verification`

| Scenario | HTTP Status | Message | `code` (enhanced) | Frontend Action |
|----------|------------|---------|-------------------|-----------------|
| **Success** | 200 | `Verification email has been sent.` | `RESEND_VERIFICATION_SUCCESS` | Show "email sent" toast, maybe update resend cooldown |
| **Email already verified** | 400 | `Email is already verified.` | `EMAIL_ALREADY_VERIFIED` | Show "already verified", redirect to login |
| **User not found** | 404 | `User not found.` | `USER_NOT_FOUND` | Show "no account with this email" |
| **Validation error** | 400 | Array of validation errors | `VALIDATION_ERROR` | Show field-level error |
| **Rate limited** | 429 | `Too Many Requests` | `RATE_LIMITED` | Show "please wait before requesting again" |

### POST `/api/v1/auth/login` (when unverified)

| Scenario | HTTP Status | Message | `code` (enhanced) | Frontend Action |
|----------|------------|---------|-------------------|-----------------|
| **Email not verified** | 409 | `Email is not verified.` | `EMAIL_NOT_VERIFIED` | Show "please verify your email" with resend link |

---

## Current Response Format (Before Enhancement)

### Success Responses

```json
// verify-email success
{ "message": "Email verified successfully." }

// verify-email already verified
{ "message": "Email already verified." }

// resend-verification success
{ "message": "Verification email has been sent." }

// registration success
{ "message": "Registration successful. Please verify your email." }
```

### Error Responses

```json
// JWT errors (TokenExpiredError / JsonWebTokenError) — ⚠️ BUG: returns 500
{ "statusCode": 500, "message": "Internal server error" }

// User not found
{ "statusCode": 404, "message": "User not found." }

// Already verified (resend)
{ "statusCode": 400, "message": "Email is already verified." }

// Email already registered
{ "statusCode": 409, "message": "Registration failed.", "error": "Email is already registered." }

// Validation errors
{ "statusCode": 400, "message": ["token must be a string"], "error": "Bad Request" }

// Login blocked
{ "statusCode": 409, "message": "Email is not verified." }
```

### Issues with Current Format

1. **No machine-readable `code` field** — Frontend must parse `message` strings to determine the exact scenario. Messages can change, breaking the frontend.
2. **JWT errors produce 500** — `TokenExpiredError` and `JsonWebTokenError` are not caught, so they fall through the global `AllExceptionsFilter` as 500 Internal Server Error. Users see a generic error instead of "link expired."
3. **Inconsistent error shape** — Some use `{ message, error }` (RegisterService), others use `{ statusCode, message }`.
4. **No distinction between "expired" and "invalid" token** — Frontend can't tell if the link is expired (show "resend" button) or malformed (show "invalid link").

---

## Enhanced Response Format (After Enhancement)

### Success Response Shape

```json
{
  "statusCode": 200,
  "message": "Email verified successfully.",
  "code": "VERIFY_EMAIL_SUCCESS"
}
```

### Error Response Shape

```json
{
  "statusCode": 400,
  "message": "Verification token has expired.",
  "code": "EXPIRED_VERIFICATION_TOKEN"
}
```

### Response Codes Enum

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VERIFY_EMAIL_SUCCESS` | 200 | Email verified for the first time |
| `EMAIL_ALREADY_VERIFIED` | 200 | Email was already verified (idempotent) |
| `RESEND_VERIFICATION_SUCCESS` | 200 | Verification email resent |
| `REGISTRATION_SUCCESS` | 201 | User registered, verification email sent |
| `EXPIRED_VERIFICATION_TOKEN` | 400 | Token has expired (beyond `JWT_EMAIL_VERIFICATION_EXPIRES_IN`) |
| `INVALID_VERIFICATION_TOKEN` | 400 | Token is malformed or signature doesn't match |
| `EMAIL_ALREADY_VERIFIED` | 400 | User tried to resend but email is already verified |
| `VALIDATION_ERROR` | 400 | DTO validation failed |
| `USER_NOT_FOUND` | 404 | User referenced in token or email not found |
| `EMAIL_ALREADY_EXISTS` | 409 | Registration with duplicate email |
| `EMAIL_NOT_VERIFIED` | 409 | Login attempt from unverified user |
| `RATE_LIMITED` | 429 | Too many requests |

### Implementation Changes

#### 1. Catch JWT errors in `EmailVerificationService.verifyEmail()`

**Before:**
```typescript
async verifyEmail(token: string) {
  const payload = this.tokenService.verifyEmailVerificationToken(token);
  // ...
}
```

**After:**
```typescript
async verifyEmail(token: string) {
  let payload: JwtPayload;
  try {
    payload = this.tokenService.verifyEmailVerificationToken(token);
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'Verification token has expired.',
        code: 'EXPIRED_VERIFICATION_TOKEN',
      });
    }
    throw new BadRequestException({
      statusCode: 400,
      message: 'Invalid verification token.',
      code: 'INVALID_VERIFICATION_TOKEN',
    });
  }
  // ...
}
```

#### 2. Add `code` field to all verification responses

**Before:**
```typescript
return { message: 'Email verified successfully.' };
```

**After:**
```typescript
return {
  statusCode: 200,
  message: 'Email verified successfully.',
  code: 'VERIFY_EMAIL_SUCCESS',
};
```

#### 3. Standardize error shapes across auth module

Update `RegisterService`, `LoginService`, and `EmailVerificationService` to use consistent `{ statusCode, message, code }` format.

---

## Frontend Integration Guide

### Handling Verify Email Response

```typescript
interface VerifyEmailResponse {
  statusCode: number;
  message: string;
  code: 'VERIFY_EMAIL_SUCCESS' | 'EMAIL_ALREADY_VERIFIED'
       | 'EXPIRED_VERIFICATION_TOKEN' | 'INVALID_VERIFICATION_TOKEN'
       | 'USER_NOT_FOUND' | 'VALIDATION_ERROR';
}

async function handleVerifyEmail(token: string): Promise<void> {
  try {
    const response = await api.post('/auth/verify-email', { token });
    const data: VerifyEmailResponse = response.data;

    switch (data.code) {
      case 'VERIFY_EMAIL_SUCCESS':
        showToast('Email verified! You can now log in.');
        redirectTo('/login?verified=true');
        break;
      case 'EMAIL_ALREADY_VERIFIED':
        showToast('This email is already verified. You can log in.');
        redirectTo('/login');
        break;
    }
  } catch (error) {
    const errData = error.response?.data;

    switch (errData?.code) {
      case 'EXPIRED_VERIFICATION_TOKEN':
        showToast('This verification link has expired.');
        showResendButton(email); // you may need to store email from URL
        break;
      case 'INVALID_VERIFICATION_TOKEN':
        showToast('This verification link is invalid.');
        showResendButton(email);
        break;
      case 'USER_NOT_FOUND':
        showToast('Account not found. Please register again.');
        redirectTo('/register');
        break;
      default:
        showToast('Something went wrong. Please try again.');
    }
  }
}
```

### Handling Resend Verification Response

```typescript
interface ResendVerificationResponse {
  statusCode: number;
  message: string;
  code: 'RESEND_VERIFICATION_SUCCESS' | 'EMAIL_ALREADY_VERIFIED'
       | 'USER_NOT_FOUND' | 'VALIDATION_ERROR';
}

async function handleResendVerification(email: string): Promise<void> {
  try {
    const response = await api.post('/auth/resend-verification', { email });
    const data: ResendVerificationResponse = response.data;

    if (data.code === 'RESEND_VERIFICATION_SUCCESS') {
      showToast('Verification email sent. Check your inbox.');
      startCooldown(60); // prevent spam
    }
  } catch (error) {
    const errData = error.response?.data;

    switch (errData?.code) {
      case 'EMAIL_ALREADY_VERIFIED':
        showToast('Your email is already verified. You can log in.');
        redirectTo('/login');
        break;
      case 'USER_NOT_FOUND':
        showToast('No account found with this email.');
        break;
      case 'RATE_LIMITED':
        showToast('Please wait before requesting another email.');
        break;
      default:
        showToast('Failed to send verification email. Try again later.');
    }
  }
}
```

### Handling Login Block

```typescript
async function handleLogin(email: string, password: string): Promise<void> {
  try {
    const response = await api.post('/auth/login', { email, password });
    // Login successful
  } catch (error) {
    const errData = error.response?.data;

    if (errData?.code === 'EMAIL_NOT_VERIFIED') {
      // Show verification prompt with resend option
      showVerificationPrompt(email);
      // Do NOT show "invalid credentials" — the password was correct
    }
  }
}
```

### Verification URL Parsing

The verification URL sent in the email has the format:
```
{FRONTEND_URL}/verify-email?token={JWT}&email={user.email}
```

Example:
```
http://localhost:3000/en/verify-email?token=eyJhbGciOiJIUzI1NiIs...&email=john@example.com
```

The frontend route `/verify-email` should:
1. Read `token` and `email` from query params
2. Call `POST /api/v1/auth/verify-email` with `{ token }`
3. Handle response as shown above
4. On success, redirect to `/login`

---

## Identified Gaps

1. **Unhandled JWT errors** — `TokenExpiredError` and `JsonWebTokenError` fall through as 500. ✅ Fixed in enhanced implementation.
2. **Template-config mismatch** — Email template says "expire in 24 hours" but actual expires is `1h`. Update the template or change `JWT_EMAIL_VERIFICATION_EXPIRES_IN`.
3. **No rate limit on verify-email** — Can be brute-forced (though JWT makes this impractical). Consider adding rate limiting.
4. **No welcome email sent** — `MailService.sendWelcomeEmail()` exists but is never called.
5. **`verifyEmail` controller method doesn't `await`** — Returns promise directly; NestJS handles it but makes error handling fragile.
6. **`.env.example` has empty `JWT_EMAIL_VERIFICATION_EXPIRES_IN`** — Would fail Joi validation at startup.

---

## Implementation Checklist

- [x] Catch JWT errors in `EmailVerificationService.verifyEmail()`, return 400 with `code: 'EXPIRED_VERIFICATION_TOKEN'` or `code: 'INVALID_VERIFICATION_TOKEN'`
- [x] Add `code` field to `VERIFY_EMAIL_SUCCESS` and `EMAIL_ALREADY_VERIFIED` responses
- [x] Add `code` field to `RESEND_VERIFICATION_SUCCESS` response
- [x] Add `code` field to `EMAIL_ALREADY_VERIFIED` (resend error), `EMAIL_ALREADY_EXISTS` (registration)
- [x] Add `code` field to `EMAIL_NOT_VERIFIED` (login block)
- [ ] Update `.env.example` to match actual values
- [ ] Update email template to match actual expiry time
