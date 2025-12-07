# REST API Plan

**Base path:** `/api`  
**Content type:** `application/json`  
**Field casing:** **camelCase**

---

## 1) Resources

- **Auth / Sessions** — register, login, refresh, logout, change password (returns token pair + user + current session).
- **Users (self profile)** — read and update your own profile; soft‑delete account.
- **Sessions (self)** — list own sessions; revoke by `session_id`.
- **Personal API Token** — generate one long-lived token per user; use it for trusted server-to-server calls.

> **Personal API Token (PAT)**  
> - Generate in **Profile → Security → API access token**. Generating again replaces the previous token.  
> - Use header `Authorization: Bearer pat_<tokenId>.<secret>`.  
> - PATs never expire automatically; revoke/regenerate if exposed.  
> - PAT has full user-level permissions but cannot manage sessions or passwords (session-only actions require normal login tokens).

> **Authn per spec:** Endpoints that include an `Authorization` header parameter: `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/change-password`, all `/api/me*` routes.

---

## 2) Endpoints & Schemas

### 2.1 Authentication & Session Lifecycle

#### POST `/api/auth/register` — Register
Creates a user and a session; returns tokens, user profile, and the created session.

**Request (RegisterRequest)**
```json
{
  "email": "user@example.com",
  "password": "string",
  "displayName": "Jane Doe",
  "avatar": {
    "dataBase64": "....",
    "mimeType": "image/webp",
    "width": 512,
    "height": 512
  }
}
```

**Response 201 (AuthResultResponse)**
```json
{
  "tokens": {
    "accessToken": "JWT_ACCESS",
    "accessExpiresIn": 600,
    "refreshToken": "OPAQUE_REFRESH",
    "refreshExpiresAt": "2025-11-08T18:00:00Z"
  },
  "user": {
    "id": "7f6e6c18-6e65-4a5c-b5bb-4e6b1c570000",
    "email": "user@example.com",
    "displayName": "Jane Doe",
    "avatar": null,
    "passwordChangedAt": "2025-09-01T11:00:00Z",
    "lastLoginAt": "2025-10-09T16:55:00Z",
    "deletedAt": null,
    "createdAt": "2025-04-03T09:15:00Z",
    "updatedAt": "2025-10-09T16:55:00Z"
  },
  "userSession": {
    "id": "5f8f6a22-38df-44e8-9a90-2e0a36fb0000",
    "issuedAt": "2025-10-09T17:58:00Z",
    "refreshExpiresAt": "2025-11-08T17:58:00Z",
    "revokedAt": null,
    "lastSeenAt": null,
    "userAgent": "Mozilla/5.0 ..."
  }
}
```

**Errors**
- 422 Validation Error (HTTPValidationError)

---

#### POST `/api/auth/login` — Login
Authenticates and creates a new session; returns the same shape as register.

**Request (LoginRequest)**
```json
{
  "email": "user@example.com",
  "password": "string",
  "userAgent": "optional user agent string"
}
```

**Response 200 (AuthResultResponse)** — identical structure as in **Register**.

**Errors**
- 422 Validation Error

---

#### POST `/api/auth/refresh` — Refresh tokens
Mints a new token pair and returns current profile and session.

**Request (RefreshRequest)**
```json
{ "refreshToken": "OPAQUE_REFRESH" }
```

**Response 200 (AuthResultResponse)** — identical structure as in **Register**.

**Errors**
- 422 Validation Error

> **Implementation note (non‑normative):** The spec doesn’t prescribe rotation strategy. Many systems rotate refresh tokens and may maintain or switch session IDs; follow your backend’s actual behavior.

---

#### POST `/api/auth/logout` — Logout current session
**Headers:** `Authorization: Bearer <accessToken>`  
**Response 204 No Content**  
**Errors:** 422 Validation Error

---

#### POST `/api/auth/logout-all` — Logout all sessions
**Headers:** `Authorization: Bearer <accessToken>`  
**Response 204 No Content**  
**Errors:** 422 Validation Error

---

#### POST `/api/auth/change-password` — Change password
**Headers:** `Authorization: Bearer <accessToken>`

**Request (ChangePasswordRequest)**
```json
{
  "currentPassword": "string",
  "newPassword": "string"
}
```

**Response 204 No Content**  
**Errors:** 422 Validation Error

---

### 2.2 Self Profile

#### GET `/api/me` — Read profile
**Headers:** `Authorization: Bearer <accessToken>`

**Response 200 (UserProfile)**
```json
{
  "id": "7f6e6c18-6e65-4a5c-b5bb-4e6b1c570000",
  "email": "user@example.com",
  "displayName": "Jane Doe",
  "avatar": {
    "dataBase64": "....",
    "mimeType": "image/png",
    "width": 640,
    "height": 640
  },
  "passwordChangedAt": "2025-09-01T11:00:00Z",
  "lastLoginAt": "2025-10-09T16:55:00Z",
  "deletedAt": null,
  "createdAt": "2025-04-03T09:15:00Z",
  "updatedAt": "2025-10-09T16:55:00Z"
}
```

**Errors:** 422 Validation Error

---

#### PATCH `/api/me` — Update profile
**Headers:** `Authorization: Bearer <accessToken>`

**Request (UpdateProfileRequest)** – either or both fields
```json
{
  "displayName": "New Name",
  "avatar": {
    "dataBase64": "....",
    "mimeType": "image/webp",
    "width": 512,
    "height": 512
  }
}
```
or clearing avatar:
```json
{ "avatar": { "dataBase64": null, "mimeType": null, "width": null, "height": null } }
```

**Response 200 (UserProfile)** — same shape as **GET /api/me**.  
**Errors:** 422 Validation Error

---

#### POST `/api/me/delete` — Soft delete account
**Headers:** `Authorization: Bearer <accessToken>`  
**Response 204 No Content**  
**Errors:** 422 Validation Error

---

### 2.3 Sessions (Self)

#### GET `/api/me/sessions` — List own sessions
**Headers:** `Authorization: Bearer <accessToken>`

**Response 200 (array of UserSessionResponse)**
```json
[
  {
    "id": "5f8f6a22-38df-44e8-9a90-2e0a36fb0000",
    "issuedAt": "2025-10-09T17:58:00Z",
    "refreshExpiresAt": "2025-11-08T17:58:00Z",
    "revokedAt": null,
    "lastSeenAt": "2025-10-10T07:21:00Z",
    "userAgent": "Mozilla/5.0 ..."
  }
]
```
**Errors:** 422 Validation Error

> **Note:** The spec returns a raw array. No pagination or filtering parameters are defined.

---

#### DELETE `/api/me/sessions/{session_id}` — Revoke a specific session
**Headers:** `Authorization: Bearer <accessToken>`  
**Path params:** `session_id: uuid`  
**Response 204 No Content**  
**Errors:** 422 Validation Error

---

## 3) Data Models (from OpenAPI)

### 3.1 `TokenPair`
```json
{
  "accessToken": "string",
  "accessExpiresIn": 600,
  "refreshToken": "string",
  "refreshExpiresAt": "2025-11-08T17:58:00Z"
}
```

### 3.2 `UserProfile`
Required: `id`, `email`, `displayName`, `passwordChangedAt`, `createdAt`, `updatedAt`.
```json
{
  "id": "string",
  "email": "user@example.com",
  "displayName": "Jane Doe",
  "avatar": {
    "dataBase64": "string",
    "mimeType": "image/png",
    "width": 640,
    "height": 640
  },
  "passwordChangedAt": "2025-09-01T11:00:00Z",
  "lastLoginAt": "2025-10-09T16:55:00Z",
  "deletedAt": null,
  "createdAt": "2025-04-03T09:15:00Z",
  "updatedAt": "2025-10-09T16:55:00Z"
}
```

### 3.3 `UserSessionResponse`
Required: `id`, `issuedAt`, `refreshExpiresAt`.
```json
{
  "id": "string",
  "issuedAt": "2025-10-09T17:58:00Z",
  "refreshExpiresAt": "2025-11-08T17:58:00Z",
  "revokedAt": null,
  "lastSeenAt": "2025-10-10T07:21:00Z",
  "userAgent": "Mozilla/5.0 ..."
}
```

### 3.4 `Avatar` / `AvatarRequest`
```json
{
  "dataBase64": "string",
  "mimeType": "image/webp",
  "width": 512,
  "height": 512
}
```

### 3.5 `AvatarUpdateRequest`
All properties are nullable; send `null` to clear.
```json
{
  "dataBase64": null,
  "mimeType": null,
  "width": null,
  "height": null
}
```

### 3.6 `AuthResultResponse`
```json
{
  "tokens": { "...": "TokenPair" },
  "user": { "...": "UserProfile" },
  "userSession": { "...": "UserSessionResponse" }
}
```

---

## 4) Errors
Where declared in the spec, **422 Unprocessable Entity** returns an `HTTPValidationError`:
```json
{
  "detail": [
    { "loc": ["body", "email"], "msg": "value is not a valid email address", "type": "value_error" }
  ]
}
```

Other runtime errors (e.g., 401/403/404) may be produced by the implementation but are **not** specified in the provided OpenAPI and are therefore not listed here.

---

## 5) Operational Notes (non‑normative)
- **Authorization header**: Where declared, use `Authorization: Bearer <accessToken>`.
- **Security & TTLs**: Token algorithms, expiry times, rotation strategy, and avatar size/type constraints are backend concerns and are **not** defined by the OpenAPI file. Refer to backend configuration/docs if needed.
- **Products auth**: The OpenAPI does not require `Authorization` for products routes; treat them as unauthenticated **unless** your deployment enforces auth at another layer.
