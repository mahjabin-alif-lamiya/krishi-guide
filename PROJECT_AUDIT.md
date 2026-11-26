# PROJECT_AUDIT.md — Phase 1: Project Audit

**Audit date:** 2026-11-26
**Auditor:** AI coding agent (read-only inspection; no application code was modified)
**Repository:** `C:\krishi-guide` → `https://github.com/mahjabin-alif-lamiya/krishi-guide.git` (branch `main`)
**Reference documents used:** `AGENTS.md`, `README.md`, and the official `Hack_the_Vibe_2026_Problem_Statement.pdf` (text extracted with `pypdf` because the agent model cannot read PDF input directly).

---

## 0. Executive summary

Krishi Guide is a **partially built foundation**, not yet a complete application.

What exists today is a solid, well-written base: a bilingual (Bangla/English) Next.js 16 App Router application with a clean light/dark theme, a working account system (registration, sign-in, sign-out, server-side sessions, rate limiting), farm CRUD, and a farm task list with a real status-transition state machine. Lint, unit tests (7/7) and the production build all pass.

What is missing is the substance the evaluation scores: **no crop recommendation engine (A02), no offline layer (A04), no plant health module, no weather integration, no AI assistant, no statistics/aggregation, no database configuration, and no deployment.** Four directories (`src/lib/rules`, `src/lib/weather`, `src/lib/assistant`, `src/lib/resilient`) exist only as `.gitkeep` placeholders.

**Current rough score position against the official 100-point framework: ~24/100 estimated** (details in section 7). No marks are claimable for A02 or A04 yet.

**Blocking issue:** there is no `.env.local`, so `MONGODB_URI` is unset. Every database-backed route returns `503`. Authentication, farms and tasks are *implemented in code* but **cannot be verified end-to-end** until a database connection is provided.

---

## 1. Project structure

```text
krishi-guide/
├── package.json              Next.js 16.4.6, React 19, Mongoose 9, Tailwind 4, ESLint 10 (JS only)
├── next.config.js            minimal (agentRules: false)
├── postcss.config.mjs        @tailwindcss/postcss
├── eslint.config.mjs         @next/eslint-plugin-next
├── .env.example              MONGODB_URI, JWT_SECRET, GEMINI_API_KEY, GEMINI_MODEL (all empty)
├── AGENTS.md                 project rules (Bangla-first, farmer-first, JS only, no TS)
├── README.md                 setup + structure (foundation-phase description)
├── frontend/                 UI components consumed by src/app
│   ├── package.json          name only, no dependencies
│   ├── app/                  globals.css, layout.js → appear UNUSED (root src/app is active)
│   ├── components/farmer/    AccountForm, CropCalendars, FarmList, FarmTasks, HomeContent
│   ├── components/layout/    SiteShell (contexts: SiteCopy, SiteAccount; language + theme)
│   └── lib/uiCopy.js         all Bangla + English UI copy
├── src/
│   ├── app/                  layout.js, page.js, globals.css
│   │   ├── account/  crops/  farms/        pages (thin wrappers)
│   │   └── api/account  api/farms  api/tasks   route.js handlers
│   ├── components/           Navbar.js, Footer.js
│   ├── data/cropCalendars.js 6 static BAMIS calendar links
│   ├── lib/                  db, account, password, planner
│   │   ├── assistant/  resilient/  rules/  weather/   ← EMPTY (.gitkeep only)
│   └── models/               User, Farm, Session, AccountAttempt
├── database/                 README.md (0 bytes), schemas/ (empty), seed/ (empty)
├── ml/                       requirements.txt (0 bytes), datasets/ (empty), crop_recommendation/, disease_detection/, shared/ (empty)
├── scripts/                  only .gitkeep
├── tests/unit/               4 test files, 7 tests
└── public/                   fonts (Inter, Noto Sans Bengali), images (farmer-field.webp, kg-emblem.webp)
```

**Architecture in use:** Next.js App Router full-stack. Pages are server components that render `"use client"` components from `frontend/`. API is Next Route Handlers. Database access via Mongoose with a global connection cache (`src/lib/db.js`). Auth via httpOnly cookie session backed by MongoDB.

**Structural note:** imports cross in both directions (`src/app` → `../../frontend/...`, and `frontend/` → `../../../src/...`). It works, but it is brittle and should be treated as an established convention, not rewritten.

---

## 2. Fully implemented features (verified working in code)

| # | Feature | Evidence |
|---|---|---|
| F1 | Bilingual BN/EN UI with language toggle, persisted preference | `frontend/lib/uiCopy.js`, `SiteShell.js` |
| F2 | Light/dark theme, persisted, system-preference default, `data-theme` on `<html>` | `SiteShell.js`, `globals.css` |
| F3 | Responsive landing page (hero, 3 service cards, about) | `HomeContent.js`, `globals.css` breakpoints 48rem/60rem |
| F4 | Responsive navbar: skip link, mobile menu with Escape-to-close, `aria-expanded`, `aria-current` | `Navbar.js` |
| F5 | Footer with labelled nav + back-to-top | `Footer.js` |
| F6 | Registration / sign-in / sign-out | `src/app/api/account/route.js` |
| F7 | Password hashing: scrypt N=32768, r=8, p=3, per-password salt, `timingSafeEqual` | `src/lib/password.js` |
| F8 | Server-side sessions: 32-byte random token, **stored SHA-256 hashed**, 7-day expiry, TTL index, revoke on logout, previous token revoked on new login | `src/lib/account.js`, `Session.js` |
| F9 | Login/register rate limiting: 5 per email + 30 per IP per 15-minute bucket | `allowAccountAttempt()` |
| F10 | CSRF protection on all POST handlers (`Origin` must match `nextUrl.origin`) | all `route.js` |
| F11 | Input validation on every API (types, lengths, ObjectId format, date format, ranges) | all `route.js` |
| F12 | Farm CRUD (create/edit/remove/list) scoped to `userId` | `api/farms/route.js` |
| F13 | Farm task list with create, status change, server-enforced transitions | `api/tasks/route.js`, `src/lib/planner.js` |
| F14 | Optimistic concurrency on tasks: update requires matching `current` status, else `409 conflict` + client refetch | `api/tasks/route.js`, `FarmTasks.js` |
| F15 | Task cap (500 per farm) enforced atomically in the query | `api/tasks/route.js` |
| F16 | Task search + status filter + date sort (client-side) | `FarmTasks.js` |
| F17 | Crop calendar lookup by BAMIS region + season, linking to the original BAMIS page | `src/data/cropCalendars.js`, `CropCalendars.js` |
| F18 | Consistent JSON error codes (`invalid`, `signIn`, `missing`, `conflict`, `limited`, `exists`, `credentials`, `unavailable`) + Bangla/English messages | `uiCopy.js` |
| F19 | Loading, empty and error states on farms/tasks/account | `FarmList.js`, `FarmTasks.js`, `AccountForm.js` |
| F20 | Unit tests, ESLint, production build all green | see section 9 |

---

## 3. Partially implemented features

| Feature | What works | What is missing |
|---|---|---|
| **Authentication** | Full code path exists | Never executed against a real database (no `MONGODB_URI`). No password reset, no email verification, no logout-everywhere, no session listing. |
| **Authorization** | `role` field exists on `User` (`farmer`/`officer`/`admin`) | **Role is never read anywhere.** No officer/admin functionality, no role-based route protection. Only resource ownership (`userId` filter) is enforced. |
| **Farm records** | CRUD + ownership | No soil type, no water source/irrigation, no location coordinates, no season — the inputs A02 will need. No duplicate-farm prevention per user. |
| **Tasks / calendar** | CRUD + transitions + filters | No automatic scheduling from crop growth stages, no due-date generation, no link between a task and a crop. Due date is a plain string, not validated against a crop calendar. |
| **Crop calendars** | 6 static BAMIS links (2 crops, 2 regions, 2 seasons) | Not real calendar data — no sowing/harvest dates stored, so nothing can be scheduled from it. Only `mung` and `maize`, only `Dhaka` and `Bogura`. |
| **UI copy** | Complete BN + EN for existing screens | Will need to grow substantially; no shared key-checking between languages. |
| **Error handling** | Server codes + client `role="status"` messages | No request timeouts, no retry, no offline fallback, no request abort on unmount for mutations, no global error boundary, no `not-found`/`error.js` pages. |
| **Tests** | 7 unit tests, all passing | No API/integration/e2e tests, no DB tests, no frontend tests, **no `test` script in `package.json`**. |

---

## 4. Missing features (not started)

### 4.1 Mandatory requirements
- **M01 third module:** Plant Health & Disease Guidance does not exist at all (no model, no API, no page, no image upload).
- **M01 end-to-end workflow:** there is no chain from *farm setup → recommendation → add to my crops → growth stage → tasks → calendar → records*. "My Crops" / `UserCrop` does not exist.
- **M02 entities:** `Crop`, `UserCrop`, `CropRecommendation`, `PlantHealthRecord`, `SavedGuide` models are all absent. `database/schemas` and `database/seed` are empty.
- **M05 statistics:** no aggregation pipeline, no farm/task/crop statistics, no dashboard, no progress percentages beyond a single `done / total` counter in `FarmTasks`.
- **M06 hardening:** no retry/timeout/failure-recovery utilities (`src/lib/resilient` is empty).
- **M08 deployment & documentation:** no live URL, no `vercel.json`, no CI, README has no architecture diagram, API docs, screenshots, A02/A04 sections.

### 4.2 Advanced challenges
- **A02 Intelligent Decisions & Optimization — NOT STARTED (0/20).** `src/lib/rules/` is an empty `.gitkeep`. There is no crop catalog, no constraint evaluation, no scoring, no ranking, no explanation output, no recommendation API or page.
- **A04 Offline-First Functionality — NOT STARTED (0/20).** `src/lib/resilient/` is an empty `.gitkeep`. There is **no service worker, no `manifest.json`, no IndexedDB, no sync queue, no offline detection, no conflict resolution.** The only client persistence is the language/theme preference in `localStorage`. (Note: task IDs and farm IDs are already generated client-side as 24-hex values, which is a good foundation for idempotent offline creates later.)

### 4.3 Other planned features
- Weather (`src/lib/weather/` empty) — no API, no cache, no timestamps.
- Bangla AI assistant (`src/lib/assistant/` empty) — `GEMINI_API_KEY`/`GEMINI_MODEL` reserved but unused; keys must stay server-side.
- ML directories under `ml/` are empty placeholders (correct — ML training is out of scope for this phase).

---

## 5. Broken / non-working items

| # | Issue | Impact | Severity |
|---|---|---|---|
| B1 | **No `.env.local`; `MONGODB_URI` unset.** Verified: `POST /api/account` (register) returns `503 {"code":"unavailable"}`; `GET /api/farms` returns `401` because no session can exist. | Authentication, farms and tasks cannot be demonstrated or tested at all. | **Critical** |
| B2 | `node --test tests/unit/` (directory form) fails with `MODULE_NOT_FOUND` on Node 24.18. Only the glob form `node --test tests/unit/*.test.mjs` works. | Anyone following a naive test command sees a failure. No `test` script exists to hide this. | Medium |
| B3 | `frontend/app/globals.css` and `frontend/app/layout.js` are unused duplicates of the root `src/app` files. | Confusion about which CSS/layout is active; risk of editing the wrong file. | Low |
| B4 | `database/README.md`, `ml/requirements.txt`, `ml/datasets/README.md` are 0 bytes. | Empty documentation placeholders. | Low |
| B5 | `npm.ps1` cannot run under this machine's PowerShell execution policy (`npm.cmd` works). | Environment-specific; affects local commands only. | Low |
| B6 | `.gitignore` ignores `.env*` except `.env.example` — correct, but **27 untracked + 5 modified files are uncommitted**, including all of Phase 2–6 work. | Work is at risk; repository does not yet reflect the current code. | Medium |

**Not broken:** `npm run lint` → clean. `npm run build` → succeeds (9 pages: `/`, `/account`, `/crops`, `/farms`, 3 API routes, `/_not-found`). `npm start` → `/`, `/farms`, `/crops`, `/account` all return `200`; `GET /api/account` → `200 {"account":null}`; `GET /api/farms` → `401` (correct, unauthenticated).

---

## 6. Security review

### 6.1 Strengths (already enforced server-side)
- scrypt password hashing with unique salt and constant-time comparison.
- Session tokens are random 32 bytes; **only the SHA-256 digest is stored**, so a DB leak does not expose usable tokens.
- `httpOnly`, `sameSite=lax`, `path=/`, `secure` in production cookies.
- Server-side ownership scoping on every farm/task query (`userId: account._id`) — a user cannot read or mutate another user's records.
- Rate limiting on credential endpoints (email + IP buckets, TTL-cleaned).
- `Origin` check on every POST → CSRF mitigation.
- Password hash excluded from queries (`select: false`) and from `toJSON`.
- Error responses never leak internals; only `error.name` is logged.
- `.env*` correctly gitignored; `.env.example` contains no values.

### 6.2 Concerns to address
| # | Concern | Recommendation |
|---|---|---|
| S1 | **No database configured** — biggest risk is untestable security, not a vulnerability. | Provide `MONGODB_URI`, then run the ownership/authorization test matrix. |
| S2 | **No rate limiting on `/api/farms` and `/api/tasks`.** | Reuse the `AccountAttempt` bucket pattern or a generic limiter. |
| S3 | **No security headers** (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`) in `next.config.js` headers(). | Add headers config. |
| S4 | Cookie lacks `__Host-` prefix; `JWT_SECRET` in `.env.example` is misleading — sessions are random tokens, not JWTs. | Either drop `JWT_SECRET` from docs or document it as unused. |
| S5 | Password policy is length-only (8–128). | Acceptable for farmers; consider a friendly strength hint, not a complexity wall. |
| S6 | No audit logging / no protection against privilege escalation (role field unused). | A03 is **not** a declared challenge — only add role checks if officer/admin features are actually built. |
| S7 | No email verification, password reset, or session revocation list UI. | Optional; document as a known limitation if not built. |
| S8 | Client-generated ObjectIds for farms/tasks. Safe today because every filter includes `userId`, but it makes idempotent offline sync possible — keep the `userId` scope on every query. | Document as an intentional A04 enabler. |
| S9 | No payload size cap beyond field validation; JSON parse failures handled. | Add a body-size consideration if large bodies appear. |

---

## 7. Mandatory requirement mapping (official rubric, 60 marks)

> Source: official problem statement, Section 02. **Note: the master instructions list M01–M07 (56 marks). The official PDF also has M08 — Deployment & Documentation (4 marks). M08 is covered by Phase 18/19 of the master plan but is not named there. Owner decision required to confirm it is in scope.**

| ID | Requirement | Marks | Current status | Estimated now |
|---|---|---|---|---|
| **M01** | Complete Functional System — 3 interconnected modules (6) + end-to-end workflow (4) + meaningful features (2) | 12 | **Partial.** Modules present: (a) crop *calendar lookup* (static links, not an advisor), (b) farm + task planner, (c) account. **Plant Health module missing.** No end-to-end chain (no My Crops, no growth stage, no recommendation→task flow). | ~4/12 |
| **M02** | Database & Persistence — CRUD (4) + persistence (2) + relationships/consistency (2) | 8 | **Partial.** CRUD code complete for User/Farm/Task with relationships and validation; **persistence unverified** (no DB). Missing entities: Crop, UserCrop, CropRecommendation, PlantHealthRecord, SavedGuide. No duplicate prevention on farms. | ~4/8 |
| **M03** | Authentication & Authorization — auth (3) + resource/role authorization (3) + session/access protection (2) | 8 | **Strong in code, unverified at runtime.** Ownership enforced server-side; sessions hardened. Roles unused. | ~6/8 pending DB verification |
| **M04** | Complex Business Logic — rule-based decisions (4) + multi-condition workflows/transitions (4) + correct outcomes (2) | 10 | **Partial.** Task status state machine + invalid-transition prevention + concurrency guard are real. Crop suitability/season/water/soil/rotation/growth-stage/task-scheduling rules **do not exist** (this is largely A02's job). | ~4/10 |
| **M05** | Dynamic Data Processing — search/filter/sort (3) + calculations/aggregation (2) + accuracy (1) | 6 | **Partial.** Task search/filter/sort only, all client-side. No statistics, no aggregation, no dashboard. | ~2/6 |
| **M06** | Error & Edge-Case Handling — validation (3) + duplicate handling (2) + failure/recovery (3) | 8 | **Partial.** Validation and duplicate/conflict handling are good (409 conflict, 409 exists, task cap, rate limit). Missing: timeouts, retries, network-failure recovery, offline fallback, error boundaries. | ~5/8 |
| **M07** | Responsive UI & Accessibility — responsive (2) + keyboard/semantics (1) + validation/feedback (1) | 4 | **Mostly done.** Mobile/tablet/desktop breakpoints, skip link, focus-visible, labelled controls, `role="status"` feedback, semantic landmarks. Needs a verification pass with a keyboard/screen reader. | ~3/4 |
| **M08** | Deployment & Documentation — live deployment (2) + repo/setup docs (2) | 4 | **Not started.** No live URL; README is foundation-level (no architecture, API docs, screenshots, A02/A04 sections). | ~1/4 |
| | **TOTAL** | **60** | | **~29/60** |

---

## 8. Advanced challenge status

### A02 — Intelligent Decisions & Optimization (20 marks) — **NOT STARTED: 0/20**

| Component | Status |
|---|---|
| Crop catalog with verified agronomic attributes | ❌ none |
| Input validation + missing-information detection | ❌ |
| Constraint evaluation (season, water, soil, rotation) | ❌ |
| Suitability scoring + ranking + alternatives | ❌ |
| Conflict / infeasible-request detection | ❌ |
| Explainable output (why / matched / unmatched / missing / risks / alternatives) | ❌ |
| Recommendation API + UI | ❌ |
| Edge-case test suite | ❌ |

**Test condition judges will run:** *"The system receives conflicting constraints or an infeasible request."* — currently would return nothing.
**Key risk:** the master rules forbid inventing agronomic thresholds. Verified source data (BAMIS/BADC/DAE publications) must be obtained and cited before any scoring weights are written.

### A04 — Offline-First Functionality (20 marks) — **NOT STARTED: 0/20**

| Component | Status |
|---|---|
| Service worker / PWA manifest | ❌ none (`manifest.json` absent, no SW registration anywhere) |
| Local persistent store (IndexedDB) | ❌ only `localStorage` for language/theme |
| Offline detection + offline UI | ❌ |
| Pending sync queue + retry | ❌ |
| Idempotent sync / duplicate prevention | ⚠️ partial foundation: client-generated 24-hex IDs + `$setOnInsert` upsert for farms |
| Conflict detection + resolution | ⚠️ partial foundation: task `409 conflict` on stale `current` status |
| Reconnection sync + status indicator | ❌ |
| Sync failure recovery | ❌ |

**Test condition judges will run:** *"Conflicting edits are made while one client is offline."* — currently impossible to demonstrate.
**Existing assets that help:** client-supplied IDs, upsert-based idempotent farm creation, optimistic-concurrency conflict pattern, `Cache-Control: no-store` on all API responses.

---

## 9. Verification actually performed (Phase 1)

| Check | Command / action | Result |
|---|---|---|
| Unit tests | `node --test tests/unit/*.test.mjs` | **PASS** — 7/7 (crop calendars 2, password 2, planner 1, user model 3 → 7 total) |
| Unit tests (directory form) | `node --test tests/unit/` | **FAIL** — `MODULE_NOT_FOUND` (see B2) |
| Lint | `npm.cmd run lint` | **PASS** — no findings |
| Production build | `npm.cmd run build` | **PASS** — compiled in 4.4s, 9 routes generated |
| Server start | `npm.cmd start` | **PASS** — ready in 288ms |
| Home / farms / crops / account pages | HTTP GET | **PASS** — all `200` |
| `GET /api/account` | HTTP GET | **PASS** — `200 {"account":null}` |
| `GET /api/farms` (unauthenticated) | HTTP GET | **PASS** — `401` (correct) |
| `POST /api/account` (register, no DB) | HTTP POST with Origin | **FAIL (expected)** — `503 {"code":"unavailable"}` because `MONGODB_URI` is unset → **B1** |
| Service worker / IndexedDB / manifest | repo-wide grep | **ABSENT** → A04 not started |
| Rules / weather / assistant code | directory listing | **EMPTY** (`.gitkeep` only) |
| Git state | `git status` | 5 modified, 27 untracked — nothing committed since `d6fffda` |
| Official PDF | extracted with `pypdf` (7 pages) | Rubric captured in sections 7–8 |

**Not tested (no database available):** registration success path, login, logout, session expiry, farm CRUD round-trip, task transitions against MongoDB, ownership isolation between two users, TTL cleanup of sessions/attempts.

---

## 10. Technical debt

1. **Dual module systems.** `src/lib/planner.js`, `password.js`, `src/data/cropCalendars.js`, and all `src/models/*` use CommonJS (`module.exports`/`require`); routes and components use ESM. Works under Webpack + Node test runner, but mixing is a maintenance hazard. *Do not rewrite — standardize only when touching a file.*
2. **Bidirectional cross-folder imports** (`src/app` ↔ `frontend/`). Brittle path depth; renaming either folder breaks the app.
3. **`frontend/package.json` and `frontend/app/`** are vestigial (no deps; `app/` unused).
4. **No shared API client.** Every component re-implements `fetch` + `response.json()` + error-code mapping + abort handling. This will be duplicated 10+ times as modules are added → extract a small `apiFetch` helper in Phase 2.
5. **No shared Bangla/English key parity check.** Divergence between `copy.bn` and `copy.en` will silently render `undefined`.
6. **Bangla copy lives in a JS object** rather than per-component; fine now, will become large.
7. **Tests not wired to `package.json`** (no `test` script), no CI, no coverage.
8. **No `error.js` / `not-found.js` / `loading.js`** route files — a thrown server error shows the framework default page.
9. **Dates are plain strings** (`YYYY-MM-DD` validated) — acceptable, but crop-calendar-driven scheduling will need a date utility.
10. **Single embedded `tasks` array on `Farm`** with a 500 cap. Fine for the scale; a separate `Task` collection may be needed for per-task crop links and aggregation.
11. **Working tree is uncommitted** (32 changed/new files) — highest practical risk right now.

---

## 11. Environment, configuration and deployment

| Item | Status |
|---|---|
| `.env.example` | Present, 4 keys, all empty: `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL` |
| `.env.local` | **Absent** → app runs, DB routes fail |
| `.gitignore` | Correct (ignores `.env*`, `node_modules`, `.next`, `.vercel`, credentials) |
| Node version | `engines >= 20.19.0`; running Node 24.18.0 — OK |
| Build mode | Webpack (Turbopack PostCSS worker fails on this Windows setup, per README) |
| Deployment config | **None** (no `vercel.json`, no CI, no Dockerfile) |
| Live URL | **None** |
| CORS | Not configured; same-origin by default + `Origin` check on POSTs |
| Logging | `console.error(error.name)` only; no structured logging |
| Database host | Planned: MongoDB Atlas (per README) — **not configured** |

---

## 12. Design direction (owner's stated preference)

Owner reference: **<https://krishi-mama.vercel.app/>** — "design like this, but Krishi Guide, no NASA data."

Observed structure of the reference site (fetched during audit):
1. Sticky header with logo + bilingual toggle + primary CTA.
2. Hero: headline, sub-copy, two CTAs, large field illustration.
3. Feature cards (3–4 across) with source/transparency notes.
4. "How it works" — numbered 4-step flow.
5. Data-source transparency cards with recorded periods.
6. Weather strip (7-day + outlook).
7. About section, multi-column footer with explore/connect links.

**Recommended mapping for Krishi Guide (green agricultural branding, clean light theme, Lucide icons, Bangla-first):**
- Hero + CTA → existing `HomeContent` hero (extend with the provided **KG logo**).
- Feature cards → the three M01 modules (Crop Advisor / Plant Health / Farm Planner).
- "How it works" → the end-to-end M01 workflow (Farm setup → Recommendation → My Crops → Tasks).
- Data-source cards → **A02 explanation panel** (why this crop, which conditions match, sources cited) and **weather freshness card** (last updated + offline fallback).
- Weather strip → Phase 13 weather module.
- Footer → keep existing, add module links.

**Must differ from the reference:** no NASA data, no satellite datasets, no market-price prediction. Use verified Bangladeshi agricultural sources (BAMIS, BADC, DAE) and an ordinary weather API.

**Logo:** `public/images/kg-emblem.webp` is already in the repo and used by the navbar — confirm it is the provided KG logo (needs owner confirmation; file is currently **untracked**).

---

## 13. Recommended implementation order (for owner approval — do not start automatically)

> Each step below should be requested and approved separately, per the task execution protocol.

| Step | Phase | Task | Why first |
|---|---|---|---|
| **0** | — | **Owner provides `MONGODB_URI` (Atlas) + confirms deployment target + approves commit/push of the 32 pending files.** | Nothing can be verified or demonstrated without a database. |
| 1 | 2 | Foundation: verify auth/farm/task E2E against real DB; add `test` script; extract shared `apiFetch` + error-code map; add `error.js`/`not-found.js`; security headers; rate limit farms/tasks. | Fixes B1/B2/S2/S3 and gives a stable base. |
| 2 | 2 | Commit current work in focused commits (owner-approved). | Removes the biggest practical risk. |
| 3 | 4–5 | Domain models (`Crop`, `UserCrop`, `CropRecommendation`, `PlantHealthRecord`, `SavedGuide`) + farm profile fields (soil/water/season) needed by A02. | Data model blocks everything else. |
| 4 | 11 | **A02 rule-based decision engine** with verified crop data + explainable output + edge-case tests. | 20 marks; also delivers M04 and part of M01. |
| 5 | 4 | M01 end-to-end workflow: recommendation → add to My Crops → growth stage → generated tasks → calendar → records; then Plant Health module. | 12 marks, the largest mandatory item. |
| 6 | 12 | **A04 offline-first**: service worker, manifest, IndexedDB store, outbox queue, sync status, idempotency, conflict resolution, recovery tests. | 20 marks; benefits from the ID/upsert foundation already present. |
| 7 | 13 | Weather API with timeout/retry/cache/timestamps/offline fallback. | Supports M06 and the UI. |
| 8 | 14 | Bangla AI assistant (server-side Gemini key, grounded, uncertainty-safe). | Reserved keys already documented. |
| 9 | 8/9 | M05 statistics/aggregation + dashboard; M06 hardening pass; M07 accessibility verification. | Fills the remaining mandatory gaps. |
| 10 | 16/17 | Full test suite + judge-ready demo scenarios. | Evidence for scoring. |
| 11 | 18/19/20 | Deploy, README (architecture, API, A02/A04, screenshots), submission package. | M08 + S01–S03. |

**Suggested next task (single step):** **Step 0 — provide `MONGODB_URI` and confirm commit/push approval**, then Step 1 (Phase 2 Foundation verification).

---

## 14. Open questions for the owner

1. **Database:** Can you provide a MongoDB Atlas connection string (or approve creating one)? Without it, Phases 2–6 cannot be verified.
2. **Git:** You asked to `git push` when work is finished. Do you approve committing the current 32 untracked/modified files now (in focused commits), or only at the end of the whole project?
3. **M08:** The official rubric has **M08 Deployment & Documentation (4 marks)** which the master instructions do not list by name. Include it explicitly?
4. **Verified crop data:** Which sources may I use for A02 agronomic rules (BAMIS calendars, BADC crop guide, DAE)? I will not invent thresholds — I need approved sources, or I will keep unknown values marked "unknown."
5. **Logo:** Is `public/images/kg-emblem.webp` the provided KG logo you shared?
6. **Design:** Should the landing page follow the krishi-mama section order (hero → features → how-it-works → transparency → weather → about → footer) with Krishi Guide branding and Lucide icons?
7. **Weather API:** Any preference (e.g. Open-Meteo, no API key) or shall I propose one in Phase 13?
8. **Test credentials:** Will you want seeded judge accounts for the demo?

---

## 15. Audit conclusion

The foundation is **well engineered and trustworthy** — careful validation, real security posture, honest error codes, passing tests. It is also **far from the 100-point target**: three of the eight mandatory requirements (M01 completeness, M05 statistics, M08 deployment) are largely unbuilt, and both declared advanced challenges (A02, A04) are at zero.

**Estimated current standing: ~29/60 mandatory + 0/40 advanced ≈ 29/100.**

No application code was modified during this audit. Awaiting owner review and approval of the next task.
