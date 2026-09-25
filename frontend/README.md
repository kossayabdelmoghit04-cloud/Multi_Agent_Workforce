# Frontend authentication

## Configuration and startup

Copy `.env.example` to `.env` if the Laravel API does not use the default `http://localhost:8000`, then set `VITE_API_URL`. Start the API and its PostgreSQL/Redis dependencies, then run:

```bash
npm install
npm run dev
```

The frontend is served at `http://localhost:5173`. Laravel must allow that origin in its CORS and Sanctum stateful-domain configuration.

## Authentication

Authentication uses Laravel Sanctum SPA cookies. The client requests `/sanctum/csrf-cookie` before public authentication mutations, sends `credentials: include` on every request, and returns the decoded `XSRF-TOKEN` as `X-XSRF-TOKEN`. No authentication token or password is persisted in browser storage.

Public routes are `/register`, `/login`, `/forgot-password`, and `/reset-password?token=...&email=...`. Protected routes are `/dashboard`, `/organizations`, `/organizations/new`, `/organizations/:organizationId`, `/invitations`, and `/invitations/:token`. On startup, `/api/auth/me` restores an existing session.

Every protected API response with status `401` goes through centralized session invalidation, except the explicitly public authentication endpoints. The invalidation clears the `AuthContext` user; `ProtectedRoute` then redirects to `/login`. A stale `419` response during an authentication mutation refreshes the CSRF cookie and is retried once.

## Current product surface

Organizations, members, invitations, the active organization switcher, and the dashboard member/invitation panels use real API data. The active organization preference is stored as `maw-active-organization-id`, but it is accepted only after it is found in a successful `/api/organizations` response. Network and server errors retain the last server-confirmed organization; an authenticated successful empty response clears it.

The responsive application shell includes a sidebar, topbar, dark/light themes, and EN/FR/AR language support with RTL for Arabic. Agent orchestration, execution analytics, recent tasks, agent/workflow/task KPIs, and the dashboard notification feed are mock/UI previews. Their navigation and actions are disabled or marked as coming soon; no corresponding backend modules are implemented.

## Verification

Run `npm run lint`, `npm test`, `npx tsc -b`, and `npm run build`. With Laravel running, verify register → dashboard → refresh → logout → protected-route redirect → login. Request a password reset, retrieve the development email from Laravel's configured mail transport, open its frontend link, reset the password, and sign in with the new password. Also exercise invalid forms, wrong credentials, expired reset links, unauthenticated dashboard access, and throttling responses.

There is no E2E suite in the repository at the end of Sprint 2.
