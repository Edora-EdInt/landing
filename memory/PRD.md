# Edora — Marketing Landing Site

## Original Problem Statement
Build a single-page marketing landing site for Edora, a modular SaaS suite for schools.
Phase 1 (current): PLAIN black-on-white HTML, system fonts, no color/animation. Copy + IA
review only — copy must be final, specific, no invented stats/testimonials/logos.

## Context on Edora
- "The operating system for schools" — a connected suite of modules, usage-based pricing,
  no baseline fee for unused modules ("Cursor for schools").
- 3 modules: (1) School ERP/admin — available now (the wedge); (2) ML assessment engine —
  later; (3) Extracurricular discovery — later.
- Differentiators: modular pay-per-active-module; free guaranteed data migration in AND out
  (no lock-in); bootstrapped, schools-first; built for CBSE/ICSE/IB/Tamil-medium first;
  currently in PILOT (small number of schools) — frame honestly as early access.

## Tech / Environment Notes
- This is a STATIC SITE project (not React/FastAPI). `/app` root serves static HTML/CSS/JS.
- Served on port 3000 via the `frontend` supervisor program: `/app/frontend/package.json`
  `start` script runs `python3 -m http.server 3000 --directory ..` (serves `/app`).
- A previously-uploaded fully-styled site was preserved at `/app/index-styled-backup.html`
  (has WebGL/GSAP/custom cursor in `/app/css` + `/app/js`). Use as reference for Phase 2 design.
- Backend supervisor program is stopped (no backend needed for this static site).

## Sections Implemented (Phase 1 — copy/IA, unstyled) — 2026-06-21
1. Hero — one-line what/who + primary CTA "Join the pilot".
2. Problem — 3 pains: teacher admin burden, rising operating costs, no extracurricular access.
3. Product — explains modular model first, then ERP (now) + assessment/extracurricular (later).
4. Why Edora is different — modular pricing, free 2-way migration, clean UX, bootstrapped.
5. Who it's for — CBSE/ICSE/IB/Tamil-medium; state boards + diaspora later.
6. Pricing — plainly states usage-based, no public numbers, finalized per pilot conversation (with reason).
7. Pilot CTA — HTML form (name/school/board/email/message) -> mailto admin.edora@gmail.com.

Contact: admin.edora@gmail.com. Form uses mailto action (no backend wiring in this pass).

## Phase 2 — Visual Design + FAQ + Live Form — 2026-06-21
- Applied full visual design to approved copy (copy UNCHANGED). Design system:
  bg #FAFAF8, dark #1A1A1A, muted #6B6B68, borders #E4E2DC/#33322E, single accent #C9A468 (flat).
  Fonts: Fraunces (H1/H2 serif), Inter (body/UI), IBM Plex Mono (eyebrows/labels/data).
  New CSS: /app/css/site.css. Old styled site's css/js no longer linked (backup preserved).
- Signature element: 3 modules plugging into a dark "EDORA CORE" spine (connector lines + plug
  notches); ERP = active/gold, assessment + extracurricular = dashed/muted "coming later".
- Added honest FAQ section (data ownership, migration-out, pilot commitment).
- Live form: FastAPI backend at /app/backend/server.py.
  POST /api/pilot-applications (stores to MongoDB `edora_db.pilot_applications`),
  GET /api/pilot-applications (admin read). Form posts via fetch to window.origin/api.
  Verified end-to-end through the ingress (correct preview host = APP_URL in supervisord.conf).
  NOTE: static site served by `frontend` program (python http.server on 3000) does NOT proxy
  /api locally — /api only routes to backend via the external ingress. Email notification to
  admin.edora@gmail.com is DEFERRED to Phase 3 (per user).
- Static pass only: no scroll/hover animation yet (next step).

## Phase 3 — Motion + Responsive/QA + Email Alerts + Admin View — 2026-06-21
- Motion (vanilla JS/CSS, no libraries, gated behind .js + prefers-reduced-motion):
  hero staggered entrance on load; section scroll reveals via IntersectionObserver
  (.reveal -> .is-visible, one-time, tied to scroll position); modular "docking" animation
  (module-system -> .is-docked: modules slide in, connectors draw, plugs pop, staggered).
- Interactive states: button/card hover (advance/brighten only), keyboard focus rings
  (2px gold + halo), CTA disabled + is-loading spinner + aria-busy.
- Responsive pass verified to 375px: no overflow, >=44px tap targets, module stack, contrast
  audit 0 WCAG AA failures. NOTE: mobile nav intentionally shows only brand + "Join the pilot"
  (Product/Pricing/FAQ links hidden <=720px) — no hamburger by design.
- Contrast fix: added --accent-ink (#6B5320) for accent-colored TEXT on light bg
  (pain numbers, card tag, pricing emphasis); gold #C9A468 reserved for fills/CTAs.
- Email alerts (Resend): POST /api/pilot-applications sends a notification to
  admin.edora@gmail.com (background task, non-blocking) from onboarding@resend.dev.
  Verified send returns a message id. CAVEAT: Resend account is on free/unverified sending
  with a very low daily quota — verify a domain in Resend for real pilot volume.
- Admin applications view: /app/admin.html (login -> JWT in localStorage -> table).
  Backend: POST /api/auth/login (single admin from env), GET /api/pilot-applications now
  PROTECTED via require_admin (Bearer). Creds in /app/memory/test_credentials.md.
- Validation added: PilotApplicationIn uses EmailStr + non-blank name/school (422 on bad input).
- Fixed HIGH bug from testing: success message moved outside the <form> so it shows after submit.

## Backlog / Next

## Phase 4 — Admin badge + CSV export + mobile menu — 2026-06-21
- Mobile menu: nav-toggle button (<=720px) opens #mobile-menu with Product/Pricing/FAQ;
  closes on link click, Escape, and outside click; aria-expanded managed. Desktop unchanged.
- Admin new-application badge (/admin.html): "N new since last sign-in" using localStorage
  edora_admin_last_seen + a per-session baseline (sessionStorage) so it persists across refresh
  and resets on sign-out / new session.
- Admin CSV export: "Download CSV" -> edora-pilot-applications.csv (RFC-4180 quoted), disabled
  when no applications.
- Testing agent iteration_2: 20/20 assertions passed, no bugs. Applied 2 polish nits after
  (badge refresh-persistence, mobile menu Escape/outside-close) and self-verified.
- P0: Visual design pass (Phase 2) — apply real styling/brand. Reference backup styled site.
- P1: Wire pilot form to a real backend/endpoint or form service instead of mailto.
- P1: SEO/meta, favicon, OG image once design is set.
