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

## Backlog / Next
- P0: Visual design pass (Phase 2) — apply real styling/brand. Reference backup styled site.
- P1: Wire pilot form to a real backend/endpoint or form service instead of mailto.
- P1: SEO/meta, favicon, OG image once design is set.
