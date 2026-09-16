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

Routes: `/register`, `/login`, `/forgot-password`, `/reset-password?token=...&email=...`, and protected `/dashboard`. On startup, `/api/auth/me` restores an existing session.

## Verification

Run `npm run lint` and `npm run build`. With Laravel running, verify register → dashboard → refresh → logout → protected-route redirect → login. Request a password reset, retrieve the development email from Laravel's configured mail transport, open its frontend link, reset the password, and sign in with the new password. Also exercise invalid forms, wrong credentials, expired reset links, unauthenticated dashboard access, and throttling responses.
