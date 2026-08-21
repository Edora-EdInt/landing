# Edora — Test Credentials

## Admin — Pilot Applications view
- URL: `<preview-url>/admin.html`
- Email: `admin.edora@gmail.com`
- Password: `ueHNN-Pz2EJ-QYNYd`
- Auth: JWT (Bearer token in localStorage). Token from `POST /api/auth/login`.

## Backend endpoints
- `POST /api/auth/login` — body `{email, password}` → `{token, email}` (public)
- `POST /api/pilot-applications` — public (form submissions); also triggers Resend email to admin.edora@gmail.com
- `GET  /api/pilot-applications` — PROTECTED (requires `Authorization: Bearer <token>`)

## Notes
- Single hard-coded admin (from backend/.env ADMIN_EMAIL/ADMIN_PASSWORD). No user registration.
- Email notifications use Resend (RESEND_API_KEY in backend/.env), sender onboarding@resend.dev.
