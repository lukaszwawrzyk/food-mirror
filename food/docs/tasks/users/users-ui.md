# Food Auth MVP – UI Architecture

## 1. Application Shell & Services

- **State & networking**
  - `AuthProvider` wraps the app and owns auth state, wiring TanStack Query with the generated OpenAPI SDK. It patches `fetch` through `authFetch` so every request carries the `Authorization` header and automatically retries once after a refresh. 
  - `tokenStorage` keeps access tokens in memory only, while refresh tokens live in memory or `localStorage` depending on “Remember me”. Hydration runs on boot, and `AuthProvider` immediately attempts a refresh if a stored token exists. 
  - After any successful login/register/refresh, `AuthProvider` seeds the `["me"]` cache (`readProfileApiMeGetQueryKey`) so profile reads are instant. 
  - `TranslationProvider` adds locale-aware strings (Polish & English today) with persistence; all auth UIs already consume `t(...)`. 
  - `queryClient` uses long-ish stale times, disables refetch-on-focus, and applies conservative retries. This keeps auth mutations responsive without surprises. 

- **Planned extension (from the plan):** Add a dedicated `TokenRefresher` that schedules a proactive refresh ~60s before expiry (decode JWT client-side), cancelling timers on logout/unmount. Also consider a small BroadcastChannel to fan out logout/refresh between tabs.

## 2. Routing & Guarding

- **Router stack:** TanStack Router renders inside `Layout`, which provides a persistent nav. Protected pages use `beforeLoad` hooks. 
- **Guarding strategy:**
  - `requireAuth` checks `tokenStorage.hasSession()` inside `beforeLoad`, redirecting to `/login?returnTo=…` while preserving query params. This matches the plan’s guard intent but is implemented as a helper instead of a component. 
  - `/login` and `/register` redirect authenticated users to a safe `returnTo` or `/`, filtering any non-relative targets. 
  - Home (`/`) is currently a public marketing shell that adapts its hero based on auth state; future “main app” routes should mount under a protected branch (e.g., `/app`) using the same guard pattern.
- **Best-of-both direction:** keep the existing helper guard but wrap it in a shared `AuthGuard` component for layout routes to simplify future protected sections and enable loading spinners while the session hydrates.

## 3. Views & UX Flows

### A. Login (`/login`)
- Card layout via `AuthCard`, translation-driven copy, and CTA to registration. 
- `LoginForm` uses React Hook Form + Zod, trims/lowercases email, defaults “Remember me” to true, collects user agent, and renders inline errors via `FormMessage`. Toasts show success/failure. 
- Plan improvement to adopt: add lightweight submit throttling and `aria-live` status text for async errors to reinforce accessibility.

### B. Register (`/register`)
- Mirrors the login card but adds `displayName`, password length validation, avatar upload with MIME/size guards, and the same remember toggle. Success signs the user in and navigates with `returnTo`. 
- Keep plan’s hint callouts (accepted formats, 10 MB cap) by exposing helper text via translations—the uploader already has a slot for it.

### C. Account Deleted (`/account-deleted`)
- Informational card with CTA buttons to login/register; tokens are cleared server-side before rendering because `AuthProvider` resets on soft delete. 

### D. Profile (`/me`)
- Single page handles profile edits, security quick actions, and language settings. Form sends only changed fields, deduplicating avatar payloads, and surfaces feedback with toasts. Quick actions route to change-password/sessions or trigger logout/delete flows. 
- Keep plan’s optimistic-update intent by exploring React Query `setQueryData` rollback helpers when wiring future mutations; currently the state updates after success only.

### E. Change Password (`/me/change-password`)
- `ChangePasswordForm` enforces current/new fields, refreshes the session on success, and toasts feedback. Wrap the form in a `Card` with copy encouraging revoking other sessions. 
- Plan reminder: surface an `InfoBox` style note explaining that other sessions will be revoked.

### F. Sessions (`/me/sessions`)
- Table lists device/user agent, issued/last seen/refresh expiry, status badges (current, revoked), and per-row revoke buttons; logout-all triggers a global sign-out and redirect. Data loads through TanStack Query using the generated options helper. 
- Future enhancement from the plan: confirmation modals for destructive actions and column sorting.

### G. Navigation & Layout
- Sticky `Navigation` component adapts links by auth state, exposes account dropdown with avatar preview, and reuses `Button`, `DropdownMenu`, and `Avatar` primitives. 
- `Layout` keeps a consistent container width, focusable main. Auth cards center within the layout via flex utilities. 

## 4. Key Components & Utilities

1. **Forms & Inputs** – Shared UI primitives supply accessible labels/messages, while `PasswordInput` adds show/hide toggle. 
2. **AvatarUploader** – Converts files to base64, validates MIME/size, previews inline, and exposes remove. Hook up plan’s optional 1:1 crop later if needed. 
3. **Return-to Handling** – `getSafeReturnTo` sanitizes navigation targets; `beforeLoad` enforces it. 
4. **Sessions API Helpers** – Generated TanStack Query helpers (`getUserSessionsApiMeSessionsGetOptions`) ensure cache keys match the backend schema. 
5. **Feedback System** – Sonner toasts unify success/error feedback; form errors map backend fields onto inputs via `ApiError`. 

## 5. Accessibility, Internationalization & Security Notes

- Semantic markup via `Card`, labelled inputs, and consistent focus states from the shared UI kit. Keep ensuring `aria-live` for toast messaging and consider inline `role="status"` for loading indicators per the plan.
- Keyboard-first design is covered through button/link semantics; continue verifying tab order on every new flow.
- All strings funnel through `useTranslation`; keep translations updated when adding copy. 
- Access token never hits storage, refresh tokens rotate on each refresh, and logout clears both memory/localStorage before redirect. 

## 6. Edge Cases & Error Handling

- Backend validation errors hydrate forms via `ApiError.fieldErrors`, with catch-all toast fallbacks (login/register/profile/change-password). 
- `returnTo` rejects absolute/hosted URLs, blocking open-redirects. 
- Soft delete triggers `AuthProvider.resetState()` and routes to the account-deleted screen. 
- Offline/network failures surface generic toasts; consider adding retry banners per the plan.

## 7. Comparison Summary

- **Plan advantages to adopt:** proactive `TokenRefresher`, submit throttling + richer a11y cues and a reusable `AuthGuard` wrapper with loading skeletons.
