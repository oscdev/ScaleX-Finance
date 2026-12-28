# CLAUDE.md

> **Auto-update rule:** Whenever you add or modify a feature in this project — a new Strapi API collection, a new frontend route, a schema field change, a new role/permission, or a migration — update this file before finishing. Keep the collections table, routes list, flow descriptions, and notes sections current.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# STARTUP INSTRUCTIONS — ALWAYS FOLLOW

Before starting **every prompt/task** (order: Graphify → Obsidian → Caveman → then implement):

* **Graphify** — Before exploring or editing code, run `graphify query "<task>"` when `graphify-out/graph.json` exists; use `graphify path "<A>" "<B>"` and `graphify explain "<concept>"` when needed. Prefer `graphify-out/wiki/` for broad navigation (`graphify export wiki` after a graph rebuild). After code changes, run `graphify update .` (AST-only). Do not skip Graphify because files “feel known.” Cursor also loads [`.cursor/rules/graphify.mdc`](.cursor/rules/graphify.mdc). See **graphify** at the end of this file.
* **Obsidian** — Vault: `/var/www/vhosts/obsidianvault`. The folder `ScaleX-Finance` inside it is a symlink to this repo (live docs and this file). Before implementing, review relevant notes for the feature area (`docs/`, this file). After changes, update those notes in the repo. Do not edit the 24 Sep backup `ScaleX-Finance.bak-2026-09-24`. Obsidian Git `basePath` is this repo; leave auto-commit, auto-push, and auto-pull at `0`.
* **Caveman** — Prefer the simplest correct fix. Avoid unnecessary complexity, duplication, abstractions, speculative refactors, or over-engineering. Same rule in [`.cursor/rules/caveman.mdc`](.cursor/rules/caveman.mdc). Speech mode (`/caveman`, “be brief”) is opt-in and is not the project default.

## Development Standards

* Follow **Strapi standards and conventions** for APIs, controllers, services, routes, content-types, lifecycle logic, validation, configuration, and database access.
* Follow **Single Responsibility Principle (SRP)** — each controller/service/helper/module should have one clear responsibility.
* Reuse existing utilities/services instead of duplicating logic.
* Keep business logic out of controllers; controllers should remain thin.
* Prefer clean, modular, testable, and maintainable code.
* Do not change existing business logic, API contracts, scoring rules, or data behavior unless explicitly required.
* Before modifying code, understand existing flow, dependencies, and side effects.
* Apply **proper try/catch** around async I/O, DB/API calls, file/Python bridges, and other failure-prone paths.
  * Catch at the right layer (service/helper preferred; keep controllers thin).
  * Log safely — no secrets, PII, or raw stack dumps to clients.
  * Return Strapi-friendly / user-safe errors; never leak internals in production responses.
  * Prefer existing project logging helpers (`activity-log`, `code-file-logger`, etc.) over ad-hoc `console.log`.
  * Backend: use [`src/utils/safe-http-error.ts`](src/utils/safe-http-error.ts) (`safeUnexpectedMessage`) for unexpected 500s; keep known domain/validation status, code, and message unchanged.
  * Frontend: use [`frontend/src/lib/safeFetch.ts`](frontend/src/lib/safeFetch.ts) (`parseJsonSafe` / `fetchJson` / `userFacingError`) on form fail-paths; do not change success UX.

## Security & Reliability

For every change, check and address where applicable:

* **CSP / security headers** — when changing scripts, inline handlers, uploads, or admin UI, verify Content-Security-Policy and related headers still hold. Prefer CSP-safe patterns (e.g. `addEventListener` instead of HTML `onclick` in admin UI). Treat new browser console **CSP/security** errors as blockers for the change that introduced them — fix headers/config; do not ignore.
* **CORS** — when touching frontend↔Strapi calls or Next rewrites, verify CORS and allowed origins; treat new browser console **CORS** errors as blockers for that change.
* Authentication, authorization, permissions, and role-based access.
* Input validation, sanitization, and safe error handling.
* SQL/ORM injection and unsafe database queries.
* XSS, CSRF, SSRF, open redirects, and unsafe file uploads.
* Sensitive data exposure, secrets, credentials, tokens, and PII in logs/responses.
* Rate limiting and abuse protection where applicable.
* Secure HTTP/HTTPS, cookies, sessions, and environment configuration.
* Dependency vulnerabilities and unsafe packages.
* Path traversal and filesystem access.
* Logging/auditing without exposing sensitive information.
* Production error handling — never expose stack traces or internal implementation details in client-facing responses.
* Strapi security configuration and secure API permissions.

## Quality Gate

Before completing every task:

* Check for regressions and unintended side effects.
* Check relevant logs and browser/server **console errors** — especially CSP, CORS, and other security warnings introduced by the change.
* Confirm **try/catch** and safe, non-leaking errors on new or changed failure-prone paths.
* Run appropriate linting, formatting, type checks, tests, and build checks.
* Verify security implications of the change.
* Remove dead code, temporary files, debug logs, and unnecessary changes.
* Update relevant documentation; run `graphify update .` after code changes; sync Obsidian/project knowledge when behavior or architecture changed.
* Keep the implementation **simple (Caveman), secure, Strapi-standard, SRP-compliant, and production-ready**.

## Project Overview

**ScaleX Finance MVP** is a fintech lead management platform with a **Strapi v5 backend** (CMS & REST API) and **Next.js 16 frontend** (React 19). The system enables advisors to manage financial leads and loan applications from potential customers. Staff and Bankers are secondary roles assigned to process loan applications.

- **Database**: PostgreSQL (pg 8.8.0)
- **Backend**: Strapi 5.36.1 + Node.js, email via Nodemailer
- **Frontend**: Next.js 16.1.6 + React 19.2.3 + TypeScript
- **Node Version**: >=20.0.0 <=24.x.x

## Directory Structure

```
├── src/                     # Strapi backend (API, CMS admin panel)
│   ├── api/                 # Content collections (see full list below)
│   │   ├── system-events/       # Activity logs + admin notifications bell + outbound email
│   │   └── bureau-data-extraction/  # Bureau PDF extraction + cibil-report-summary storage
│   ├── admin/               # Custom admin panel extensions
│   ├── extensions/          # Plugin customizations
│   ├── middlewares/         # Request/response middlewares
│   └── index.ts             # Bootstrap logic (advisor role setup, admin user sync)
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js App Router routes
│   │   │   ├── advisor-dashboard/        # Advisor dashboard (leads + loan apps)
│   │   │   ├── advisor-onboarding/       # Advisor registration (State→District cascading selects via india-states-districts)
│   │   │   ├── advisor-login/            # Advisor auth
│   │   │   ├── lead-form/                # Lead capture form
│   │   │   ├── loan-application/         # Loan application flow
│   │   │   ├── loan-application-success/ # Post-submission success page
│   │   │   ├── lenders/                  # Lenders directory
│   │   │   ├── products/                 # Financial products
│   │   │   ├── about-us/                 # About Us page
│   │   │   ├── contact/                  # Contact Us page
│   │   │   └── components/               # Shared React components
│   │   ├── lib/             # Utility functions (strapi.ts, safeStorage.ts, logger.ts)
│   │   └── data/            # Static data/constants
│   ├── next.config.ts       # Next.js rewrites (proxies /strapi-api/* → http://127.0.0.1:1337/api/*)
│   └── tsconfig.json        # TypeScript config
├── config/                  # Strapi config files
├── database/
│   └── migrations/          # Knex migration files (run on Strapi startup)
├── Data-Import-Manager/     # CSV import (table/zipcodes/; UI at /data-import-manager on Next)
├── package.json             # Root package (Strapi only)
└── frontend/package.json    # Frontend package
```

## Common Commands

### Backend (Strapi)

```bash
# Development with hot reload
npm run dev                  # Starts Strapi on http://localhost:1337 and /suite on :4100

# Build admin panel
npm run build

# Production start (no reload)
npm run start                # Starts Strapi and /suite on :4100

# Strapi console
npm run console

# Upgrade Strapi
npm run upgrade

# Dry-run upgrade
npm run upgrade:dry
```

### Bureau Data Extraction (Python)

Requires a project-root **`.venv`** — created automatically on first `npm run dev` if missing. See [docs/Python-Integration-Bureau-Data-Extraction.md](docs/Python-Integration-Bureau-Data-Extraction.md).

```bash
# Start Strapi — auto-creates .venv + installs Python deps on first run if needed
npm run dev

# Troubleshooting only — re-run extraction for a lead (Strapi must be running)
npm run extract:bureau -- <leadId> "<leadName>"
```

### Data Import Manager (CSV → PostgreSQL)

CSV upsert tools under [`Data-Import-Manager/`](Data-Import-Manager/). Datasets live in `table/<name>/` (e.g. `table/zipcodes/`). **Browser UI:** open **`/data-import-manager`** on the Next.js frontend (same domain — no extra port). CLI optional. See [Data-Import-Manager/README.md](Data-Import-Manager/README.md).

```bash
# Browser (with frontend running)
# → /data-import-manager

# CLI upsert zip_codes_to_lenders from Data-Import-Manager/table/zipcodes/upload/*.csv
npm run import:zipcodes

# Validate only (no DB writes; leave files in upload/)
npm run import:zipcodes -- --dry-run
```

### Frontend (Next.js)

```bash
cd frontend

# Development with hot reload
npm run dev                  # Starts on http://localhost:3000

# Build for production
npm run build

# Production start
npm run start

# Lint code
npm run lint
```

### Running Both Locally

To develop locally, you typically need both running:
1. **Terminal 1**: `npm run dev` (from root) → Strapi on :1337 **and** Automation Testing `/suite` on :4100
2. **Terminal 2**: `cd frontend && npm run dev` → Next.js on :3000 (rewrites `/suite` and `/strapi-api/*`)

### Playwright E2E (`Automation-Testing/e2e/`)

```bash
cd Automation-Testing

# Run Business Loan POM E2E suite (reads bl_live-run.csv + client doc/; requires Strapi :1337 + Next.js :3000)
npm run test:e2e

# Single-row smoke or headed browser run
E2E_MAX_ROWS=1 npm run test:e2e
npm run test:e2e:headed

# Open Playwright HTML report
npm run test:e2e:report
```

## Strapi API Collections

All collections live in `src/api/`. Each has `controllers/`, `services/`, `routes/`, `content-types/`.

### Core Business Collections

| Collection | Purpose | Key Fields |
|---|---|---|
| `advisor` | Advisor accounts (DSAs) | `advisorId`, `fullName`, `email`, `password` (bcrypt, `private`), `advisorStatus`, `state`, `district`, `pinCode`, `panNumber`, `specialization`, `earnings` |
| `lead` | Customer leads submitted via advisor referral | `fullName`, `email`, `mobileNumber`, `requiredAmount`, `selectedProduct`, `leadType`, `leadStatus`, `advisorReferralId`, `parentAdvisorId`, `employmentType`, `propertyType`, `pinCode`, `panCard`, `aadharCard` |
| `loan-application` | Full loan application tied to a lead | `leadId`, `applicantName`, `loanType`, `loanAmount`, `status`, `form_data`, `assignedStaffId`, `assignedBankerId`, docs fields (panCard, aadharCardFront/Back, salarySlips, itrYear1/2/3, auditedBooksDoc, businessRegProofDoc multiple, etc.) |
| `lead-remark` | Conversation/remarks history on a lead | `leadId`, `advisor_admin_staff_remark`, `banker_admin_staff_remark` |
| `product` | Financial product definitions | `title`, `description`, `logo`, `isActive` (boolean, default true) |
| `user-product-mapping` | Maps admin users (staff/bankers) to products | `adminUserId`, `user_role` (staff/banker), `product` (known loan titles stored as `PL` \| `BL` \| `HL` \| `LAP`; other product titles unchanged). Invite dropdown still shows the product title; create/update lifecycle coerces the code. Lead assignment matches `lead.selectedProduct` to this code |
| `loan-app-section-permission` | Controls which sections Advisor/Staff/Banker can see in loan forms (Super Admin always full access; no Loan Application rules tab on Super Admin role) | `roleId`, `roleName`, `permissions` |
| `system-events` | Activity logs + Notifications (admin bell) + outbound Email | UID `api::system-events.activity-log` (table `activity_logs`); REST `/api/activity-logs*`; admin `/admin/activity-logs/*` (incl. role-scoped `GET /admin/activity-logs/notifications`); thin `services/activity-log.ts` facade → `activity/` (log-event, queries, categories), `notifications/` (`bell-dedupe`, `role-scope`, `list-for-bell`), `email/` (`outbound-send`, `email-audit`, `template-loader`, `templates/*.html` — loan-application, lead-status-update, advisor-registration, registration-welcome, forgot-password); no `emails` entity table — see [docs/Activity-Log.md](docs/Activity-Log.md) and [docs/Email-Templates-Guide.md](docs/Email-Templates-Guide.md); admin UI domains: **Lead** \| **Email** \| **Users & Auth** \| **System** |


### Lender Master

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `lender-master` | Strapi API module for master lender registry + serviceable pincodes + scoring catalog | Module path `src/api/lender-master/`; see [docs/Lender-Master.md](docs/Lender-Master.md) |
| `lenders-catalog` | Content type inside `lender-master`; master registry of financial institutions (replaces deprecated `lender`/`lenders` table) | UID: `api::lender-master.lenders-catalog`; table `lenders_catalog`; REST `/api/lenders-catalogs`; fields `lenderName`, `lenderType`, `lenderCode`, `isActive`, optional image `logo`. Admin list columns: ID, LOGO, LENDERNAME, LENDERTYPE, LENDERCODE. Matched Lender cards use `logo` when a file is attached. Logo files sync only between Media Library folder **Lenders Logos** and `public/uploads/lenders_logos/` (`{lenderCode}.ext`). Saving a logo deletes the default `public/uploads/{hash}` file and responsive copies (`thumbnail_`, `small_`, `medium_`, `large_`). `LENDERS_LOGOS_MIRROR_WATCH=false` disables the disk watcher |
| `zip-code` | Content type inside `lender-master`; serviceable pincodes per lender **and loanType** | UID: `api::lender-master.zip-code`; table `zip_codes_to_lenders`; REST `/api/zip-codes`; soft-links via `lenderCode`; required `loanType` (`PL` \| `BL` \| `HL` \| `LAP`); PL/BL PINCODE loads rows for that product only; partial UNIQUE + lookup index `(lender_code, loan_type, is_active)`; hidden from Content Manager; CSV upsert via `/data-import-manager` or `npm run import:zipcodes` ([Data-Import-Manager](Data-Import-Manager/README.md)) |
| `lender-scoring-criteria` | Content type inside `lender-master`; platform criterion catalog (weights + JSON bands) | UID: `api::lender-master.lender-scoring-criteria`; table `lender_scoring_criteria`; REST `/api/lender-scoring-criterias`; hidden from Content Manager; PL scoring engine loads via `catalog-loader` |

### Personal Loan Eligibility

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `personal-loan-eligibility` | Strapi API module for ON/OFF lender matching (19-step engine) | Module path `src/api/personal-loan-eligibility/`; see [docs/Personal-Loan-Eligibility.md](docs/Personal-Loan-Eligibility.md) |
| `lenders-criteria-pl` | Per-lender PL eligibility thresholds | UID: `api::personal-loan-eligibility.lenders-criteria-pl`; table `lenders_criteria_pl`; REST `/api/lenders-criteria-pls`; soft-links via `lenderCode`; hidden from Content Manager |
| Match APIs | Run eligibility + scoring for a lead | `GET /api/personal-loan-eligibility/loan-type?leadId=` (DB product resolve for AI Match); `GET/POST /api/personal-loan-eligibility/matched-lenders?leadId=` (auto-routes Business Loan → BL engine); `POST /api/personal-loan-eligibility/evaluate`; compact text audit under `logs/personal-loan/pl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log`; pipeline `ELIGIBILITY → SCORING → RANK`; Admin **AI Match** → `/lenders?leadId=` shows lenders with `score >= 40` only |
| Step 3 (`PL-CIBIL` / `PL-FTB`) | CIBIL or first-time borrower | FTB when `cibil_score` ∈ `{−1, 0, 1}` or no open accounts → `PL-FTB`; else `PL-CIBIL` (`score >= min_cibil`) |
| Step 4 (`PL-DPD-LATEST`) | Latest open-account DPD | `latestDpdDays <= max_dpd_days_allowed`; SKIP if threshold null or no history; activity `PL_ELIGIBILITY_RULE` / `_SKIP` + file `logStep` |
| Step 6 (`PL-INCOME`) | Minimum Monthly Income | Uses `netSalary + otherIncomeAmount` when `hasOtherIncome` is true; otherwise `netSalary` vs `min_monthly_income`; SKIP when threshold null |
| Step 8 (`PL-FOIR`) | FOIR | `existingTotalEmi / totalMonthlyIncome <= foir`; EMI from accounts whose `account_type` does **not** contain Card; `totalMonthlyIncome` same base as PL-INCOME; FAIL if totalMonthlyIncome null/≤0 |
| Step 9–10 (`PL-DPD-3M` / `PL-DPD-12M`) | DPD Last 3m / 12m | Per lender: count **account–month delay events** where payment-history `dpdDays > max_dpd_days_allowed` (same month on two accounts = 2), then compare to `max_dpd_count_*months` |
| Step 12 (`PL-CC-UTIL`) | Credit card utilization | Accounts whose `account_type` contains Card; PASS ⇔ `ccUtil <= max_cc_utilization_ratio`; **SKIP** when no Card accounts (`ccLimit=0` and `ccOutstanding=0`) or threshold null; same no-CC SKIP as `BL-CC-UTIL` |
| Step 15 (`PL-PF`) | PF Deducted rule | Compares `form_data.incomeDetails.pfDeducted` vs `lenders_criteria_pl.pf_required`; SKIP when PF not required, FAIL when required but not true |

### Business Loan Eligibility

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `business-loan-eligibility` | Strapi API module for ON/OFF BL lender matching (20-step engine) | Module path `src/api/business-loan-eligibility/`; APIs `GET/POST /api/business-loan-eligibility/matched-lenders`, `POST /api/business-loan-eligibility/evaluate`, CRUD `/api/lenders-criteria-bls`; see [docs/business-loan/business-loan-eligibility/](docs/business-loan/business-loan-eligibility/) |
| `lenders-criteria-bl` | Per-lender BL eligibility thresholds | UID: `api::business-loan-eligibility.lenders-criteria-bl`; table `lenders_criteria_bl`; REST `/api/lenders-criteria-bls`; soft-links via `lenderCode`; hidden from Content Manager; includes `minInterestRate` / `maxInterestRate` (percent, seeded) |
| Match engine | 20 ON/OFF rules then scoring handoff | Order: ACTIVE → PINCODE → CIBIL\|FTB → CURRENT-OVERDUE → AGE → ENTITY → TURNOVER → VINTAGE → AMOUNT → FOIR → CC-UTIL → DPD-3M/12M/DAYS → UNSECURED → ENQ-EXCLUDE → ENQ-1M/3M → AUDITED → SETTLED-WO; **BL-CC-UTIL** SKIPs when no credit-card accounts (`ccLimit=0` and `ccOutstanding=0`, same as PL); **BL-AMOUNT** uses `leads.required_amount` (fallback `loan_applications.loan_amount`); blocks without loan app / bureau (`BL_ERR_*` 422); file audit `logs/business-loan/bl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log`; scoring [`src/api/business-loan-scoring-criteria/`](src/api/business-loan-scoring-criteria/); activity `BL_ELIGIBILITY_*` |
| Seed | 44 lender criteria rows | [`database/lenders-criteria-bl.sql`](database/lenders-criteria-bl.sql) — run via `psql` after Strapi creates the table |
| Frontend AI Match | `/lenders?leadId=` | Business Loan → BL matched-lenders (+ scoring); Personal Loan → PL matched-lenders (+ scoring) |

### Business Loan Scoring

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `business-loan-scoring-criteria` | A.3 weighted scoring + rank (≥40 display) | Module path `src/api/business-loan-scoring-criteria/`; engine only (rules, pipeline, `score`/`rank`); catalog `lender_scoring_criteria` (`loan_type = Business Loan`) in `lender-master`; see [docs/business-loan/business-loan-scoring/](docs/business-loan/business-loan-scoring/) ([scoring_rules.md](docs/business-loan/business-loan-scoring/scoring_rules.md) locked formulas) |
| Catalog | 13 BL criteria (weights sum 100) | `ITR_DOCUMENTATION` / `BUSINESS_REGISTRATION_PROOF` STATIC full weight (3 pts each); `ROI_COMPETITIVENESS` 6; `MAX_LOAN_ADEQUACY` 4; rest same formulas as PL |
| Scoring APIs | Score / rank helpers | `POST /api/business-loan-scoring-criteria/score`; `POST /api/business-loan-scoring-criteria/rank`; orchestrated from BL `matched-lenders` after A.1 PASS |
| Pipeline | Locked order | `ELIGIBILITY → SCORING → RANK`; 13 criteria (weights sum 100); `minDisplayScore = 40` for AI Match UI |
| File audit | Per-lead scoring log | `logs/business-loan/bl-scoring/<leadId>-<Name>_YYYY-MM-DD.log` + activity `BL_SCORE_*` |

### Personal Loan Scoring

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `personal-loan-scoring-criteria` | A.3 weighted scoring + rank (≥40 display) | Module path `src/api/personal-loan-scoring-criteria/`; engine only (rules, pipeline, `score`/`rank`); catalog table lives in `lender-master`; see [docs/personal-loan-scoring-criteria/](docs/personal-loan-scoring-criteria/) |
| Seed data | Import 11 PL criteria rows + 13 BL rows | [`database/lender-scoring-criteria.sql`](database/lender-scoring-criteria.sql) — run via `psql` after Strapi creates the table; BL weights sum 100; `ITR_DOCUMENTATION` / `BUSINESS_REGISTRATION_PROOF` use `STATIC` |
| Scoring APIs | Score / rank helpers | `POST /api/personal-loan-scoring-criteria/score`; `POST /api/personal-loan-scoring-criteria/rank`; orchestrated from `matched-lenders` after A.1 PASS |
| Pipeline | Locked order | `ELIGIBILITY → SCORING → RANK`; 11 criteria (weights sum 100); `minDisplayScore = 40` for AI Match UI |
| File audit | Per-lead scoring log | `logs/personal-loan/pl-scoring/<leadId>-<Name>_YYYY-MM-DD.log`; lender `summary.criterionScores` + `PL_SCORE_*` activity events |
| Rounding | Criterion + total | Round half-up to integer on each criterion `points`; `totalScore` = sum of rounded points before rank/display |

### Personal Loan / Lender Matching & Bureau Extraction

| Collection / module | Purpose | Key fields / notes |
|---|---|---|
| `bureau-data-extraction` | Strapi API module for bureau/salary PDF extraction and persistence | UID: `api::bureau-data-extraction.cibil-report-summary`; Python sub-project in `integrations/python/`; Strapi service `python-bridge.ts` + `POST /api/cibil-report-summaries/extract` |
| `cibil-report-summary` | Content type inside `bureau-data-extraction`; stores structured bureau + salary JSON per lead | `leadId`, `loanApplicationId` (optional), `cibilData`, `salarySlipData`, `dataSource` (`PDF_EXTRACTION` for AI/PDF pipeline); table `cibil_report_summary`; hidden from Content Manager |

See [docs/Lender-Master.md](docs/Lender-Master.md), [docs/Python-Integration-Bureau-Data-Extraction.md](docs/Python-Integration-Bureau-Data-Extraction.md), [docs/BRD-Personal-Loan.md](docs/BRD-Personal-Loan.md), [docs/HLD-Personal-Loan.md](docs/HLD-Personal-Loan.md), [docs/LLD-Personal-Loan.md](docs/LLD-Personal-Loan.md).

### CMS / Page-Content Collections

These are single-type or collection-type entries managed via Strapi admin for frontend content:

| Collection | Purpose |
|---|---|
| `homepage` | Home page content |
| `header` | Global header content |
| `footer` | Global footer content |
| `global-setting` | Site-wide settings |
| `lead-form-page` | Lead capture form page content |
| `loan-application-page` | Loan application page content |
| `product-page` | Products page content |
| `advisor-registration-page` | Advisor onboarding page content |

## Architecture Patterns

### Strapi Backend

- **Bootstrap Logic** (`src/index.ts`):
  - Creates a `strapi-advisor` admin role on startup
  - Syncs approved advisors to Strapi admin users (enables dashboard login)
  - Grants Advisor Media Library `plugin::upload.read` + `plugin::upload.assets.create` so Lead View **Add Document** can call `/upload/folders` and `/upload` (Document Details View/Edit only gates UI via `loan-app-section-permission`)
  - When an advisor is approved, an admin account is auto-created with their email/password
  - Heals Media Library admin permissions on boot via **per-role** `admin_permissions` rows (never shared): Super Admin gets all `plugin::upload.*` (incl. `read` for `GET /upload/files`); Advisor gets `plugin::upload.read` + `plugin::upload.assets.create` for Lead View **Add Document**. Shared rows were wiped when Settings → Roles saved another role. Production `npm start` loads `dist/` — run `npx tsc` (or rebuild) after changing [`src/index.ts`](src/index.ts) before restarting pm2
  - Links Advisor, Staff, and Banker to loan-application CM `explorer.read|create|update` via **per-role** permission rows (incl. `form_data`), healed on every boot so Settings → Roles save for one role does not permanently orphan the others
  - Starts the Automation Testing dashboard on `:4100` (`SUITE_DASHBOARD=false` skips; no-ops if the port is already in use; installs `Automation-Testing` npm deps on first boot if missing; waits until the port listens before logging started). Live Run / import / upload / type-regen disk writes must not bounce Admin: chokidar server restart is gated by `watchIgnoreFiles` in [`config/admin.ts`](config/admin.ts) (`Automation-Testing`, `graphify-out`, `Data-Import-Manager`, `types`, CLAUDE, bureau python); Vite Admin full reload is gated by `server.watch.ignored` in [`src/admin/vite.config.ts`](src/admin/vite.config.ts) (same plus `logs`, `public`, `frontend`, `docs`, `scratch`, `venv` / `.venv`). Form/admin document uploads under `public/` are covered by the Vite list.
- **System events** (`src/api/system-events/`): One module for Activity logs, Notifications (admin bell over `activity_logs`), and outbound Email. Content-type UID `api::system-events.activity-log` (table `activity_logs`; REST `/api/activity-logs*`). Thin Strapi facade [`services/activity-log.ts`](src/api/system-events/services/activity-log.ts) delegates to `activity/` (write + queries), `notifications/` (`bell-dedupe`, `role-scope`, `list-for-bell`), and `email/` (SMTP + audit). Admin bell loads `GET /admin/activity-logs/notifications` (JWT): **Admin** = all recent info/warning rows; **Advisor** = leads where `advisorReferralId` / `parentAdvisorId` match; **Staff/Banker** = leads on loan apps where `assignedStaffId` / `assignedBankerId` match; bell allowlists summary actions only (Eligibility Created / Scoring Created / AI Match generated / Bureau Extracted — no per-lender eligibility/scoring). Activity Logs Lead timeline collapses bureau to Started+Completed per day; dedupes eligibility/scoring/AI Match run summaries **once per action+lead+UTC-day** (ignores `correlationId`); lender chips via `GET /admin/activity-logs/active-lenders?leadId=` (server resolves PL/BL; exclusive active criteria table); Eligibility tab shows **Lenders (N)** (active PL/BL criteria only) with Show/Hide JSON from `metadata.conditions[]`; Scoring tab **Lenders (N)** = scored banks only (`PL_/BL_SCORE_LENDER`), score-desc, SCORED+Score badge + criterion JSON (incl. `SCORED`); `PL_/BL_SCORE_RUN_DONE` shows **N lenders scored** after Timestamp; Eligibility/Scoring parent badges exclude per-lender rows. Activity Logs page is not role-filtered in this pass. Lead create logs `LEAD_CREATED` (metadata includes referral/parent when set); Add New Lead as Advisor auto-stamps `advisorReferralId`; Lead View Advisor/Parent saves log `LEAD_ADVISOR_ASSIGNED` (one event per changed field). Loan-application create in [`loan-application` controller](src/api/loan-application/controllers/loan-application.ts) calls `strapi.service('api::system-events.activity-log').onLoanApplicationCreated()` (lead create does **not** send mail). Recipients: every active Super Admin user with email + one advisor (`notifyingAdvisorId` from loan-form session `strapiAdvisorId`, else lead `advisorReferralId`) — applicant is not emailed. Subject: `New Loan Application for {PL|BL|HL|LAP} : {Applicant Name}` (code only). One flat HTML per event under `email/templates/<event>.html` (loan-app: `email/templates/loan-application.html` — greeting `Hello {{recipientName}} ({{recipientRole}})`; product body e.g. `PL (Personal Loan)`; amount en-IN commas; City/PIN from `form_data.addressDetails.city` + lead `pinCode`). Same template also on Lead View assignment when the assignee id **changes to non-empty**: Advisor / Parent Advisor (`onLeadAdvisorAssigned` from lead PUT) and Staff / Banker (`onLoanStaffBankerAssigned` from loan-app PUT of `assignedStaffId` / `assignedBankerId`) — assignee only, not Super Admins. SMTP via Nodemailer in [`config/plugins.ts`](config/plugins.ts) (`SMTP_*` env); send logic in [`email/outbound-send.ts`](src/api/system-events/email/outbound-send.ts). Kill switch: Global Setting `emailsIsEnabled` (independent of bell `notificationsIsEnabled`). `EMAIL_*` audit helpers in [`email/email-audit.ts`](src/api/system-events/email/email-audit.ts). Logs `EMAIL_DISPATCHED` / `EMAIL_FAILED` / `EMAIL_SKIPPED` with category `EMAIL`; skips set `metadata.skipReason`. Activity Logs **Email** tab: event sub-tabs All/Dispatched/Failed/Skipped; collapsible lead cards (header lead id/name + recipients when expanded; Failed/Skipped show short reason on the person line; **no Loan app ID** in header or Show details); dark **Show details** (no Template / loanApplicationId lines); no severity dropdown. `EMAIL_FAILED` with `535 Incorrect authentication data` → fix `SMTP_USERNAME` / `SMTP_PASSWORD` (and allowed From) in `.env`, then **restart Strapi** so the email plugin reloads env.
- **Admin Extensions** (`src/admin/`): Custom admin panel UI overrides; **Lead View Dashboard** (`LeadViewDashboard/`) for loan-app list + `currentLeadId`; **list overview banners** — Leads (status counts; empty `leadStatus` counts as **New**), Advisors / Lenders Catalog / Products / Admin Users (Total · Active · Inactive) use CM/admin `pagination.total` via [`cmCount.ts`](src/admin/shared/cmCount.ts) (`pageSize=1`, not capped at 100); mounts in table overrides + [`activeInactiveOverviewMounts.tsx`](src/admin/bootstrap/overrides/activeInactiveOverviewMounts.tsx). **Refresh Stats** updates banner counts via AJAX and patches the open CM list RTK cache after a fresh `GET /content-manager/collection-types/...` ([`triggerCmListRefetch.ts`](src/admin/shared/triggerCmListRefetch.ts)) — AJAX only, no page/route reload or `adminApi.endpoints` initiate. **Loan Application CM edit** (`LoanForm/LoanApplicationEditForm.tsx`) replaces native flat CM form on record edit with funnel-scoped fields matching the public loan form (select/radio/checkbox/state→district). Admin always shows every field in the Product → Funnel → Step schema for that record (`getFieldsForFunnel(..., { ignoreShowWhen: true })`); visibility does not depend on `form_data` completion. **Step field values** use `getAdminLoanFormDisplayData()` — saved funnel `form_data` stays visible after reload (Live Run / public submit is not blanked when `LOAN_APP_SUBMITTED` is missing from activity). **Tick saves** merge via `getAdminLoanFormSaveBase()`. Loan-app lookup in Lead View is **leadId-only** (no email/phone fallback). Shared field schema in `src/shared/loan-form/`. CM dashboard lists force newest-first IDs for all roles (`id:DESC` leads/lenders/admin users; `advisorId:DESC` advisors) via [`enforceListSettings.ts`](src/admin/LeadOverview/enforceListSettings.ts) + fetch interceptor. Strapi v5 persists list `sort`/`filters`/`pageSize` in localStorage (`STRAPI_LIST_VIEW_SETTINGS:<path>`); opening a Leads / Advisors / Lenders Catalog list URL **without** `filters`/`_q` drops only the saved `filters` (early history wrapper in [`injectEarlyCSS.ts`](src/admin/bootstrap/injectEarlyCSS.ts)) so the full list shows; a user sort change on any CM list resets `page=1`; Leads search with a 1–6 digit term maps to exact `id` match (not substring `_q`); filter-chip × gets `aria-label="Remove filter"`. `domOverrides` re-attaches its `<main>` MutationObserver when Strapi swaps `<main>` (1 s identity check + URL change) so View Lead / AI Match render on every page. Footer and **Configure the view** “Entries per page” share one page size per collection ([`pageSizeSync.ts`](src/admin/bootstrap/pageSizeSync.ts)); a config-save lock prevents the stale list URL from wiping a Configure the view save, while footer dropdown clicks clear the lock so list pagination still works. **Advisors list Login** ([`advisorTableOverride.tsx`](src/admin/bootstrap/overrides/advisorTableOverride.tsx)) logs in via `/admin/login` with `deviceId` + `rememberMe`, then clears prior `jwtToken` cookie/storage + ScaleX role keys only on success (avoids `/admin/users/me` 401 mid-swap) so Loan Application Section permissions match a normal Advisor login; contact icons use `addEventListener` (not HTML `onclick`) for CSP; section-perm role resolve uses [`resolveSectionRoleId.ts`](src/admin/bootstrap/resolveSectionRoleId.ts).
- **Direct DB access**: Uses `strapi.db.query()` API (Strapi v5 pattern), not raw SQL

### Next.js Frontend

- **App Router**: Uses `src/app/` directory with file-based routing
- **API Proxy**: The `next.config.ts` rewrites:
  - `/strapi-api/upload` → `http://127.0.0.1:1337/api/upload`
  - `/strapi-api/:path*` → `http://127.0.0.1:1337/api/:path*`
  - `/suite` and `/suite/:path*` → `http://127.0.0.1:${SUITE_PORT||4100}/suite` (or `SUITE_PROXY_ORIGIN`)
  - This allows frontend to call Strapi without CORS issues; `/suite` requires Strapi to have bound that port (restart Strapi after deploy, not only Next)
- **Components**: Shared UI in `src/app/components/` — `Header`, `Footer`, `MobileNav`, `MaintenanceShield`
- **Data Layer** (`src/lib/`):
  - `strapi.ts` — `strapiPublicApi()` helper for building API URLs
  - `safeStorage.ts` — `safeLocalStorage()` / `safeSessionStorage()` wrappers (SSR-safe)
  - `logger.ts` — client-side logging utility

### User Roles & Access

The platform has three distinct admin roles:

| Role | Description | Access |
|---|---|---|
| `Advisor` | Lead generator / DSA | Manages their own leads and loan applications |
| `Staff` | Internal processor | Assigned to loan applications via `assignedStaffId`; product-gated via `user-product-mapping` |
| `Banker` | Bank-side reviewer | Assigned via `assignedBankerId`; product-gated; has separate remark field |

- Approved advisors are synced to Strapi admin users on bootstrap (`advisorStatus: 'Approved'`)
- Staff and Bankers are admin users with `user-product-mapping` records determining which products they handle
- `loan-app-section-permission` (Settings → Users → Roles → Loan Application Section) controls which steps/fields are viewable/editable in Lead View / loan form UI for Advisor, Staff, and Banker
- **Passwords (bcrypt-only):** Advisor `password` is hashed on create/update ([`hash-advisor-password.ts`](src/api/advisor/utils/hash-advisor-password.ts)); Approved sync copies that hash to `admin_users` ([`sync-admin-user.ts`](src/api/advisor/utils/sync-admin-user.ts)) on advisor save and on every boot; an existing admin user with the same email that holds any **non-Advisor** role (Super Admin / Staff / Banker) is skipped (`[Advisor Sync] Skipped …` warn) so its password and roles are never overwritten. Existing plaintext rows are migrated by [`database/migrations/2026.10.06T12.00.00.hash-advisor-passwords.js`](database/migrations/2026.10.06T12.00.00.hash-advisor-passwords.js). Stored passwords cannot be revealed — Show/Hide only applies to a newly typed password. Super Admin **Login as Advisor** → [`POST /admin/advisors/impersonate`](src/api/advisor/utils/impersonate-advisor.ts).
- **Custom Actions** (Settings → Roles → Collection Types tab, injected row): `addNewLead: { show }` (default on) gates nav “Add New Lead”; `showHidePassword: { show }` (default off) gates the eye for **typing** a new password (Advisor ScaleX eye / Users native eye) — not decryption; `dashboardWidgets: { show }` (default off) gates Strapi homepage widgets and **Add Widget** on `/admin`. Super Admin always allowed for these gates; other roles opt-in for password eye and dashboard widgets. UI in [`addNewLeadPermission.ts`](src/admin/bootstrap/overrides/addNewLeadPermission.ts); [`passwordRevealOverride.ts`](src/admin/bootstrap/overrides/passwordRevealOverride.ts); [`dashboardWidgetsOverride.ts`](src/admin/bootstrap/overrides/dashboardWidgetsOverride.ts)
- Bootstrap grants Content Manager `explorer.read|create|update` on `api::loan-application.loan-application` (including `form_data`) to Advisor, Staff, and Banker as **per-role permission rows** (healed on every boot). Settings → Roles save for one role must not be treated as shared RBAC — it can orphan other roles until bootstrap re-creates their rows. Advisor/Staff/Banker GET/PUT 403 after editing another role’s CM checkboxes → restart Strapi + re-login
- Staff/Banker loan-app CM **list** views are scoped client-side via `fetchInterceptor` GET filters on `assignedStaffId` / `assignedBankerId` (not applied to PUT/POST saves)

### Lead & Loan Application Flow

1. Advisor shares referral link → customer submits **Lead** via `/lead-form`
2. Advisor reviews lead in `/advisor-dashboard` → initiates **Loan Application**
3. Customer completes loan application at `/loan-application` (multi-step form with document uploads)
   - `form_data` on `loan_applications` stores **only sections for steps in the selected loan-type funnel** (from `getSteps(loanType, occupation)`). Unused steps are omitted — e.g. Business Loan has no `incomeDetails` / `propertyDetails`; Personal Loan has no `businessDetails` / `propertyDetails`. See [docs/business-loan/business-loan-flow/business-loan-flow.md](docs/business-loan/business-loan-flow/business-loan-flow.md) for the step → section map.
   - Income step (`form_data.incomeDetails`) for Personal Loan, Home Loan (salaried), and LAP (salaried) includes: `companyName`, `designation`, `companyAddress`, `netSalary`, `salaryMode`, `jobStability` (months as numeric string), `pfDeducted` (boolean), `hasOtherIncome` (boolean), and when `hasOtherIncome` is true: `otherIncomeSource`, `otherIncomeAmount`
   - **Business Loan** funnel: Business → Personal → Residence → Other → Docs → Submit.
     - **Business Details:** numeric `turnover` in **Lakh**, `age` in years, multi-select `regProofs` (options include Shop Registration Certificate), Yes/No `auditedBooks`; layout pairs Business Type + Audited Books, and Registration Proof (left) + Address (right).
     - **Documents:** Aadhaar/PAN/CIBIL/Bank Statement/ITR years + `Business Type - {type}` (`proprietorshipDoc`) + conditional `auditedBooksDoc` + one upload per selected reg proof (`businessRegProofDoc` multiple); 3-col grid with equal note slots (empty amber boxes when no note); sequential `#` for visible docs only.
     - See [docs/business-loan/business-loan-flow/business-loan-flow.md](docs/business-loan/business-loan-flow/business-loan-flow.md).
4. Staff is assigned (`assignedStaffId`) to process the application
5. Banker is assigned (`assignedBankerId`) for final review
6. Remarks/conversation history tracked in `lead-remark` (separate fields per role type)
7. On success, customer is redirected to `/loan-application-success`

### Bureau Data Extraction Flow (partial — implemented)

**Bidirectional API Uploads mirror** (`src/api/loan-application/services/api-uploads-mirror/`): Media Library `API Uploads/{leadFolder}/` ↔ disk `public/uploads/api_uploads/{leadFolder}/`. Add, rename/move, replace, and delete stay in sync on both sides; disk-only drops auto-register in Media Library. Reentrancy guards prevent mirror loops. On Strapi boot: one-shot **`reconcileApiUploads()`** heals drift; **`chokidar`** watches `public/uploads/api_uploads/` (disable with `API_UPLOADS_MIRROR_WATCH=false`; use one watcher per multi-instance deploy). Manual repair: `POST /admin/api-uploads/reconcile` (admin Bearer JWT). Upload lifecycles on `plugin::upload.file` / `plugin::upload.folder` mirror ML → disk; watcher mirrors disk → ML.

1. Documents uploaded during `/loan-application`, **Lead View → Add Document** (`POST /api/loan-applications/sync-documents` after admin upload), **admin Content Manager** (loan-application media fields — **Save** after attach), or **dropped on disk** under `api_uploads/{leadFolder}/` → mirrored to the paired tree (`cibilReport` / `cibil_report.pdf`; re-upload/replace on either side re-queues extraction)
2. **`syncLeadDocumentsToDisk`** (delegates to mirror `mirror-to-disk`) via public form create, `POST /api/loan-applications/sync-documents`, upload lifecycles, or [`cibil-lifecycle-sync.ts`](src/api/loan-application/services/cibil-lifecycle-sync.ts) (loan-application `afterCreate`/`afterUpdate` when media changes; Strapi v5 `documentId`/`connect` payloads; deferred `setImmediate` sync). When `cibil_report.pdf` is present on either side, **`queueBureauExtraction`** runs Python extraction in the background (no manual `npm run extract:bureau`). **CIBIL uploads** are renamed to `cibil_report.pdf` on **both** disk (`mirror-to-disk` / `promoteCanonicalCibilReportOnDisk`) and Media Library (`syncCanonicalCibilMediaFile` in `cibil-hook.ts` — renames the `loanApp.cibilReport` linked file via morph table `files_related_mph`; deletes only unlinked duplicate CIBIL PDFs; **`preserveFileIds`** protects in-flight uploads). **CIBIL re-upload** promotes the newest `*cibil*.pdf` to canonical `cibil_report.pdf` (overwrites old on disk); ML cleanup runs only on explicit `fieldKey: cibilReport` sync (not upload lifecycle early-return path) to avoid deleting the new file before `sync-documents`; re-triggers extraction when mtime changes; bureau per-lead log file resets on re-run via `resetModuleLeadLog`. **CIBIL disk/ML desync guard** (`cibil-disk-bytes.ts`): mirror-delete **defers** canonical disk unlink when a newer `cibilReport` morph exists on the loan app; CIBIL mirror uses **atomic** copy (`*.tmp` → rename) instead of unlink-before-copy; `syncCanonicalCibilMediaFile` calls `ensureCibilReportBytesOnDisk` **before** setting ML `url`; bureau queue and `promoteCanonicalCibilReportOnDisk` run only when `cibil_report.pdf` exists on disk; failed mirror (`inner?.ok`) no longer triggers CIBIL side effects; `sync-documents` retries `mirrorFileToDisk` when canonical disk file is still missing after CIBIL upload. **Drift heal:** boot / `POST /admin/api-uploads/reconcile` copies ML-only `cibil_report.pdf` from hash storage when bytes exist. **Auto-queue skips** when `cibilData._extractionMeta.sourcePdfMtimeMs` matches on-disk PDF. **Duplicate queue coalescing** + **`logEventDeduped`** on `BUREAU_EXTRACT_*`. Watcher mirrors per lead folder (serialized) with connection-pool retry. Manual `POST /api/cibil-report-summaries/extract` always re-runs.
3. **`python-bridge.ts`** spawns Python (`pdf_extractor/tests/test_field_extraction.py`); auto-resolves `<project-root>/.venv/bin/python3`
4. Python extracts bureau fields → `pdf_extractor/data/outputs/extracted_fields.json`, including:
   - PERSONAL DETAILS: `consumer_name`, `date_of_birth`, `gender`
   - CONTACT / EMAIL / EMPLOYMENT: `telephone_numbers` (top 2), `email_id` (top 1), `employment_account_type`, `employment_date_reported`, `occupation`
   - OPEN ACCOUNTS: structured `open_accounts[]` (ACCOUNT DETAILS + PAYMENT STATUS; payment history last 12 months)
   - ENQUIRY DETAILS: structured `enquiries[]` (member, date, purpose; last 3 months)
   - Also: `cibil_score`, `pan_number`, `permanent_address`, `active_unsecured_loan_count` (Active/open accounts of **all** types — Vendor1 + Vendor2)
5. Service reads JSON outputs and upserts via **`strapi.db.query()`** into `cibil_report_summary` (`cibilData` JSON)
6. PDF input directory: `public/uploads/api_uploads/{leadId}-{applicantNameNoSpaces}/`
7. Troubleshooting re-run: `POST /api/cibil-report-summaries/extract` or `npm run extract:bureau`
8. **Not yet wired:** matching engine consumption; full salary-field pipeline

Config / parsers: vendor switch in `test_field_extraction.py` via `detect_vendor()` → `Vendor1_NormalCIBIL` ([`configs/fields_normal.yaml`](src/api/bureau-data-extraction/integrations/python/pdf_extractor/configs/fields_normal.yaml) + `extract_open_accounts.py` / `extract_enquiries.py` / `extract_telephone_numbers.py`) or `Vendor2_PolicyBazaar` ([`configs/fields_policybazaar.yaml`](src/api/bureau-data-extraction/integrations/python/pdf_extractor/configs/fields_policybazaar.yaml) + `*_policybazaar.py` parsers). Same `cibilData` keys for PL/BL eligibility/scoring; Vendor2 may leave DOB/PAN/employment null. `vendorId` stored in `cibilData._extractionMeta` and `BUREAU_EXTRACT_COMPLETED` metadata. Backups: `pdf_extractor/_backup_20260713_155651/`, `backups/bureau-fields-remove-legacy_*`, `backups/docs-bureau-extract/`.

Setup: [docs/Python-Integration-Bureau-Data-Extraction.md](docs/Python-Integration-Bureau-Data-Extraction.md)

## Database & Migrations

Migrations are in `database/migrations/` and run automatically on Strapi startup (Knex-based).

Recent migrations:
- `2026.05.25` — Rename staff-product-mappings table
- `2026.05.26` — Add `user_role` column to user-product-mappings
- `2026.06.01` — Drop product columns from admin_users (moved to user-product-mapping)
- `2026.06.01` — Rename advisor_remark → `advisor_admin_staff_remark`, add `banker_admin_staff_remark`
- `2026.07.14` — Drop `advanced_lenders_criteria_pl`, `hdfc-bank-pages`, `axis-bank-pages`, `lender_business_exclusions` (removed modules)
- `2026.07.28` — Drop unused PL criteria columns (`max_dpd_count_6months`, `max_new_personal_loans_6months`, `typical_interest_rate`)
- `2026.08.07` — Activity log Lead Timeline columns (`lead_id`, `lead_name`, `category`, `correlation_id`) + enum/backfill
- `2026.09.11` — Zip `loan_type` + partial UNIQUE indexes (`2026.09.11T12.00.00.zip-codes-loan-type.js`)
- `2026.09.11` — Additive indexes for all `src/api/` custom tables (`2026.09.11T18.00.00.custom-table-indexes.js`) — `CREATE INDEX IF NOT EXISTS`; UNIQUE only after duplicate preflight (skip + warn if dirty); covers lookups on `loan_applications`, `leads`, `lead_remark`, zip PINCODE, `activity_logs`, scoring/catalog/`is_active`, mappings, CMS `published_at`, etc.
- `2026.09.14` — Canonical `loan_type` codes `PL|BL|HL|LAP` on `loan_applications`, `zip_codes_to_lenders`, `lender_scoring_criteria` (+ coerce `leads.selected_product` / mappings when matched) (`2026.09.14T12.00.00.loan-type-codes.js`)
- `2026.09.23` — Drop orphan `email_notifications` after rename to `api::email.email` (`2026.09.23T12.00.00.drop-email-notifications-table.js`)
- `2026.09.24` — Drop unused `emails` scaffolding table after email absorbed into `system-events` (`2026.09.24T12.00.00.drop-emails-table.js`)
- `2026.10.06` — Hash plaintext `advisors.password` to bcrypt (cost 10) and sync matching `admin_users.password` (`2026.10.06T12.00.00.hash-advisor-passwords.js`)
- `2026.10.07` — Rewrite full loan names on `user_product_mappings.product` only to `PL|BL|HL|LAP` (`2026.10.07T18.00.00.user-product-mapping-loan-codes.js`). Rows already coded, and other product titles, are unchanged

## Environment Setup

Copy `.env.example` to `.env` and update:
- `HOST`, `PORT` (Strapi server)
- `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET` (Strapi security)
- `JWT_SECRET`, `ENCRYPTION_KEY` (API auth)
- **`PUBLIC_URL`** — optional pin for the public Admin origin (no trailing slash); still drives `server.url` / `admin.absoluteUrl`. Email CTAs (welcome / invite / forgot-password) are built at send time in [`src/utils/resolve-admin-public-url.ts`](src/utils/resolve-admin-public-url.ts) as `{origin}{admin.path}/auth/...` via [`src/utils/admin-spa-path.ts`](src/utils/admin-spa-path.ts) (`getAdminSpaPath` from `config/admin.ts` `url`). Origin prefers the triggering request (`X-Forwarded-Host` / `Host`), then `PUBLIC_URL` if set. No code default domain. Links are skipped only when both are missing. Custom Admin SPA navigations use [`src/admin/shared/adminPath.ts`](src/admin/shared/adminPath.ts) (`ADMIN_PATH`); Admin **APIs** stay under `/admin`.
- **`ADMIN_PATH`** — Admin SPA path only ([`config/admin.ts`](config/admin.ts) `url`; no trailing slash). Default `/admin`. Set in root `.env`; Next inlines it as `NEXT_PUBLIC_ADMIN_PATH` ([`frontend/next.config.ts`](frontend/next.config.ts)). Custom SPA navigations: [`src/admin/shared/adminPath.ts`](src/admin/shared/adminPath.ts) (`adminAppUrl`). Admin REST fetches: [`src/admin/bootstrap/adminPath.ts`](src/admin/bootstrap/adminPath.ts) (`adminApiUrl` → always `/admin/...`). Emails / Header / maintenance: [`src/utils/admin-spa-path.ts`](src/utils/admin-spa-path.ts). Rebuild Admin + frontend after changing; proxy the SPA path on Apache/nginx. Strapi 5.36.1 hard-codes `window.location.href = '/admin/auth/login'` on any admin API 401 (stale session after restart / expiry); [`src/admin/vite.config.ts`](src/admin/vite.config.ts) rewrites that line at bundle time (Vite `transform` for `npm run build`, `optimizeDeps.esbuildOptions` `onLoad` for dev) to use `process.env.ADMIN_PATH`; `node_modules` is not patched. `/admin` pages stay 404 by design. After a Strapi upgrade, delete `node_modules/.strapi/vite` and re-check the 401 redirect (the rewrite is a no-op if Strapi changes that line).
- Database connection details (if not using default localhost)
- **Python extraction:** bootstrap `ensurePythonEnvironment()` auto-creates `.venv` and installs deps on first `npm run dev`; optional `PYTHON_PATH` in `.env`
- **API Uploads mirror:** `API_UPLOADS_MIRROR_WATCH=false` disables the disk → Media Library `chokidar` watcher (default on); run watcher on one Strapi instance only in multi-node deploys
- **Automation Testing `/suite`:** started from Strapi bootstrap on `:4100` (`npm run start` or `npm run dev`). Next rewrite still proxies `/suite` there — **restart Strapi after server pull**, not only `scalex-frontend`, or Next logs `ECONNREFUSED 127.0.0.1:4100`. Bootstrap installs `Automation-Testing` npm deps if `node_modules` is missing and waits until the port listens. Set `SUITE_DASHBOARD=false` to skip, or `SUITE_PORT` / frontend `SUITE_PROXY_ORIGIN` to change the origin. `npm run dashboard` in `Automation-Testing/` is optional. `config/admin.ts` `watchIgnoreFiles` includes `**/Automation-Testing/**`, `**/graphify-out/**`, `**/Data-Import-Manager/**`, `**/types/**`, and `**/CLAUDE.md` so suite reports, CSV imports, type regen, and doc edits do not **restart** the Strapi server; [`src/admin/vite.config.ts`](src/admin/vite.config.ts) `server.watch.ignored` mirrors those plus `**/logs/**`, `**/public/**`, `**/frontend/**`, `**/docs/**`, `**/scratch/**`, `**/venv/**`, `**/.venv/**` so Vite does not **full-reload** the Admin UI when those trees change (incl. form/admin uploads under `public/uploads/`).

### Global Setting — logging toggles

Admin **Global Setting** single type:

| Field | UI meaning | Controls |
|-------|------------|----------|
| `activityLoggingIsEnabled` | Activity Logs | DB `activity_logs` (errors/critical still write when off) |
| `codeLevelLoggingIsEnabled` | Code-level logs | Disk files under `logs/<module>/` (per-lead when lead known) |
| `emailsIsEnabled` | Emails | SMTP via `system-events` `email/outbound-send` (OFF → no send + `EMAIL_SKIPPED` in Activity Logs **Email** tab) |
| `notificationsIsEnabled` | Notifications | Admin bell only (independent of Emails); feed is role-scoped via `GET /admin/activity-logs/notifications` — Admin = all; Advisor/Staff/Banker = associated leads only; allowlisted bell actions (pipeline + assignment with Lead ID + role); no View All Logs; dedupe action+lead |
| `loggingRetentionDays` | Log retention (days) | Midnight cron ([`config/cron-tasks.ts`](config/cron-tasks.ts)) deletes Activity Log rows with **no `leadId`** (system rows) **and** code-level files under `logs/` older than this (default 30). Lead-linked Activity Log rows (lead timeline history) are never purged |

File log convention (lead runs): `logs/<product>/<module>/<leadId>-<NameNoSpaces>_YYYY-MM-DD.log`  
Example: `logs/personal-loan/pl-eligibility/125-TestDeveloper_2026-08-07.log`  
System / no-lead fallback: `logs/<product>/<module>/<basename>_YYYY-MM-DD.log` (basename only — nested module keys like `personal-loan/pl-eligibility` do not embed `/` in the filename).

**Overwrite on rerun:** When a per-lead log file already exists for the same UTC day, each module **truncates it at the start of a new run** (via `resetModuleLeadLog` in [`code-file-logger.ts`](src/utils/code-file-logger.ts)) instead of appending. Applies to PL/BL eligibility, PL/BL scoring, bureau extraction (re-extract), and lead submission on new lead submit (`LEAD_SUBMIT_*`); loan-app / validation lines append within the same submission journey.

| Module | Path |
|--------|------|
| PL eligibility | `logs/personal-loan/pl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log` |
| PL scoring | `logs/personal-loan/pl-scoring/<leadId>-<Name>_YYYY-MM-DD.log` |
| PL lead submission | `logs/personal-loan/pl-lead-submission/<leadId>-<Name>_YYYY-MM-DD.log` (Strapi lead create, loan-app create, client audit) |
| PL bureau extraction (Python) | `logs/personal-loan/pl-bureau-extraction/<leadId>-<Name>_YYYY-MM-DD.log` |
| BL eligibility | `logs/business-loan/bl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log` |
| BL scoring | `logs/business-loan/bl-scoring/<leadId>-<Name>_YYYY-MM-DD.log` + activity `BL_SCORE_*` |
| BL lead submission | `logs/business-loan/bl-lead-submission/<leadId>-<Name>_YYYY-MM-DD.log` (same writer as PL; routed by `loanType` / `selectedProduct`) |
| BL bureau extraction (Python) | `logs/business-loan/bl-bureau-extraction/<leadId>-<Name>_YYYY-MM-DD.log` |

Shared helper: [`src/utils/code-file-logger.ts`](src/utils/code-file-logger.ts) — product routing via `resolveLoanTypeForLead()` (`lead.selectedProduct` first; loan-app `loanType` kept in sync on save via loan-application lifecycles).  
Submission audit helper: [`src/utils/pl-lead-submission-logger.ts`](src/utils/pl-lead-submission-logger.ts).

**Events** (one JSON line each): `LEAD_SUBMIT_SUCCESS`, `LEAD_SUBMIT_ERROR`, `LOAN_APP_SUBMIT_SUCCESS`, `LOAN_APP_SUBMIT_ERROR`, `VALIDATION_ERROR`, `CLIENT_ERROR`. **`ADMIN_UPDATE`** (admin CM / Lead View saves): **one cumulative JSON line** per lead log file with `updates: [{ timestamp, form, field, value }, …]` — only non-empty field values; re-editing the same `form`+`field` replaces that entry. **Document Details** uploads (media fields / Lead View Add Document) log as `form: "Document Details"`, `field: "<doc label>"` (e.g. `CIBIL Report`), `value: "<filename>"`. `LEAD_SUBMIT_SUCCESS` / `LOAN_APP_SUBMIT_SUCCESS` unchanged (full payload JSON; file reset on new submit).

**Writers**

| Trigger | Source |
|---------|--------|
| `POST /api/leads` success/error | [`src/api/lead/controllers/lead.ts`](src/api/lead/controllers/lead.ts) |
| `POST /api/loan-applications` success/error | [`src/api/loan-application/controllers/loan-application.ts`](src/api/loan-application/controllers/loan-application.ts) |
| Admin lead / loan-app save (CM, Lead View) | [`src/api/lead/content-types/lead/lifecycles.ts`](src/api/lead/content-types/lead/lifecycles.ts), [`src/api/loan-application/content-types/loan-application/lifecycles.ts`](src/api/loan-application/content-types/loan-application/lifecycles.ts) → single `ADMIN_UPDATE` JSON (cumulative `updates` array; upsert by `form`+`field`) in the **record’s** product folder + `{leadId}-{Name}_YYYY-MM-DD.log`; resolves `documentId`/`id` via [`findLoanAppFromLifecycleEvent`](src/api/loan-application/services/admin-change-log.ts); media-only loan-app updates → Document Details rows via [`appendAdminDocumentUploadLog`](src/utils/pl-lead-submission-logger.ts) |
| Lead View Add Document (`sync-documents`) | [`src/api/loan-application/controllers/loan-application.ts`](src/api/loan-application/controllers/loan-application.ts) `syncDocuments` → `appendAdminDocumentUploadLog` when `docType` + mirror ok |
| Client validation / upload errors | `POST /api/pl-submission-audit/log` ← [`frontend/src/lib/plSubmissionLogger.ts`](frontend/src/lib/plSubmissionLogger.ts) |
| Automation Testing Suite | [`Automation-Testing/`](Automation-Testing/) — offline PL/BL fixtures + **Live Run** (no files = one `[SUITE-TEST]` lead from `documents/default/{product}/sample-default-*.csv` named scenarios PL-01..25 / BL-01..25; `cibil` filenames resolve from product folder or shared [`documents/default/CIBIL/`](Automation-Testing/documents/default/CIBIL/) Normal + Policy Bazaar samples; CSV + Documents together = max 5 rows; CSV overwrite `documents/upload/{product}/live-run.csv`; PDFs persist under `public/uploads/api_uploads/{leadId}-{name}/`; **Business Loan CSV `turnover` = full ₹**, converted to Lakh in `form_data`; typical BL amount/turnover sized above PL from `lenders_criteria_bl`; suite report / Journey Demo show full ₹) + Journey Demo (eligibility **Show** filter matches Live Run `report.html`: All / Eligible only / Failed only) / Search; offline `pipeline-defs.js` lists full PL 19 + BL **20** steps (incl. `BL-CC-UTIL` no-CC SKIP formula); fixtures/Live Run use live `evaluateCcu`; dashboard at **`/suite`** starts with Strapi (`npm run start` / `npm run dev` → `:4100`; Next rewrite). After server pull restart **Strapi and** Next. See [`Automation-Testing/README.md`](Automation-Testing/README.md) |

PII in `fields` is masked server-side (PAN/Aadhaar); `pdfPasswords` values are omitted (keys only). Pre-lead-create client validation uses module daily fallback when `leadId` is absent.

## Key Files to Know

- **[src/index.ts](src/index.ts)** — Bootstrap logic for advisor role creation and syncing; starts `/suite` dashboard on `:4100` ([`src/utils/start-suite-dashboard.ts`](src/utils/start-suite-dashboard.ts))
- **[frontend/next.config.ts](frontend/next.config.ts)** — API rewrite rules, `/suite` → Automation Testing dashboard (`SUITE_PORT` / `SUITE_PROXY_ORIGIN`, default :4100), `experimental.proxyClientMaxBodySize: '100mb'` (Live Run CSV+PDF multipart; default 10mb caused client HTTP 500), and allowed origins
- **[Automation-Testing/](Automation-Testing/)** — Automation Testing Suite (offline fixtures, Live Run writes `[SUITE-TEST]` leads, Journey Demo / Search); open `/suite` while Strapi is running (Next only proxies; it does not bind :4100); CSV+Documents Live Run total upload should stay under ~95 MB — Apache `LimitRequestBody` + Next `proxyClientMaxBodySize` (see [Automation-Testing/docs/Live-Run-Upload-Limit.md](Automation-Testing/docs/Live-Run-Upload-Limit.md) / [apache-LimitRequestBody.md](Automation-Testing/docs/apache-LimitRequestBody.md)); suite API 400/500 reasons append to `Automation-Testing/reports/errors/suite-errors_YYYY-MM-DD.log`
- **[frontend/src/lib/strapi.ts](frontend/src/lib/strapi.ts)** — `strapiPublicApi()` URL helper
- **[frontend/src/lib/safeStorage.ts](frontend/src/lib/safeStorage.ts)** — SSR-safe localStorage/sessionStorage wrappers
- **[src/api/](src/api/)** — All Strapi collections
- **[frontend/src/app/](frontend/src/app/)** — All frontend routes and pages
- **[src/api/system-events/](src/api/system-events/)** — Activity logs + Notifications (admin bell) + Email; UID `api::system-events.activity-log`; thin `services/activity-log.ts` → `activity/`, `notifications/` (`bell-dedupe`, `role-scope`, `list-for-bell`), `email/` (`outbound-send`, `email-audit`, `templates/<event>.html`); bell via `GET /admin/activity-logs/notifications` (Admin = all; Advisor/Staff/Banker = lead association); `logEvent` / `logEventDeduped`; `onLoanApplicationCreated` → Super Admins + advisor only (no applicant); Lead View assign Advisor/Parent → `onLeadAdvisorAssigned`; Assign Staff/Banker → `onLoanStaffBankerAssigned` (same `loan-application.html`); Lead status change → `onLeadStatusChanged` (`lead-status-update.html` to every assigned Advisor/Parent/Staff/Banker); advisor form submit → `onAdvisorRegistrationSubmitted` (`advisor-registration.html` to applicant + Super Admins); advisor Approved or admin Invite user → `onRegistrationWelcome` (`registration-welcome.html`; invite role label Super Admin / Banker / Staff / Advisor from the invited role, Super Admin audited as `admin`); admin forgot-password HTML from same folder via [`config/admin.ts`](config/admin.ts) `forgotPassword.emailTemplate` (Strapi path — not gated by `emailsIsEnabled`); SMTP [`config/plugins.ts`](config/plugins.ts); gated by `emailsIsEnabled` (custom sends); Activity Email tab = event sub-tabs + collapsible lead groups + `skipReason` (no severity filter); Email person lines map `metadata.role` (`admin`/`advisor`/`parent_advisor`/`staff`/`banker`) to Super Admin / Advisor / Parent Advisor / Staff / Banker (not bare “Recipient”); `loan-application.html` uses nested fixed-width tables for client forward compatibility; coverage in [docs/Activity-Log.md](docs/Activity-Log.md) and [docs/Email-Templates-Guide.md](docs/Email-Templates-Guide.md)

- **[src/api/lead/](src/api/lead/)** — Lead API; on create logs `LEAD_SUBMIT_SUCCESS` / `LEAD_SUBMIT_ERROR` to `logs/personal-loan/pl-lead-submission/<leadId>-<Name>_YYYY-MM-DD.log`; exposes `POST /api/pl-submission-audit/log` for client validation errors
- **[docs/business-loan/business-loan-flow/business-loan-flow.md](docs/business-loan/business-loan-flow/business-loan-flow.md)** — Business Loan funnel steps, Business Details layout, documents UI, funnel-scoped `form_data` shape (turnover in Lakh; no unused sections), and database schema
- **[docs/business-loan/business-loan-eligibility/Database-Schema.md](docs/business-loan/business-loan-eligibility/Database-Schema.md)** — Planned `lenders_criteria_bl` SQL column map; `min_annual_turnover` / loan amounts in ₹ (absolute)
- **[src/api/business-loan-eligibility/](src/api/business-loan-eligibility/)** — BL eligibility thresholds + 20-step matching engine (`runBlEligibilityMatch`; file audit in `logs/business-loan/bl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log`)
- **[docs/business-loan/business-loan-eligibility/eligibility_rules.md](docs/business-loan/business-loan-eligibility/eligibility_rules.md)** — 20-step BL ON/OFF eligibility rules (AI Match; includes `BL-AMOUNT`)
- **[docs/business-loan/business-loan-eligibility/Business-Rules-Data-Contract.md](docs/business-loan/business-loan-eligibility/Business-Rules-Data-Contract.md)** — BL ON/OFF business rules + data contract (JSON)
- **[docs/business-loan/business-loan-eligibility/API-References.md](docs/business-loan/business-loan-eligibility/API-References.md)** — BL eligibility APIs (criteria CRUD, matched-lenders, evaluate) — **Implemented**
- **[docs/business-loan/business-loan-eligibility/Validation-Rules.md](docs/business-loan/business-loan-eligibility/Validation-Rules.md)** — BL match validation, `BL_ERR_*` / `BL_FAIL_*`, `logs/business-loan/bl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log`
- **[docs/business-loan/business-loan-eligibility/Seed-Data.md](docs/business-loan/business-loan-eligibility/Seed-Data.md)** — Seed JSON for 44 BL lender criteria rows (`eligible_entity_types` full phrases)
- **[src/api/business-loan-scoring-criteria/](src/api/business-loan-scoring-criteria/)** — BL scoring/ranking engine (`score` / `rank`; loads `api::lender-master.lender-scoring-criteria` with `loan_type = Business Loan`; file audit in `logs/business-loan/bl-scoring/<leadId>-<Name>_YYYY-MM-DD.log`)
- **[docs/business-loan/business-loan-scoring/](docs/business-loan/business-loan-scoring/)** — BL scoring docs ([scoring_rules.md](docs/business-loan/business-loan-scoring/scoring_rules.md) locked 13-criterion formulas; schema, seed, business rules, APIs, validation/logging)
- **[frontend/src/app/loan-application/LoanApplicationForm.tsx](frontend/src/app/loan-application/LoanApplicationForm.tsx)** — `getSteps()` + submit; builds `form_data` only for steps in the selected funnel
- **[frontend/src/app/loan-application/businessLoanConfig.ts](frontend/src/app/loan-application/businessLoanConfig.ts)** — BL reg-proof options, slugs, notes, `buildBusinessLoanDocFields`, turnover/age parsers
- **[src/api/loan-application/](src/api/loan-application/)** — Loan app API; on create logs `LOAN_APP_SUBMIT_*` to per-lead submission file; **bidirectional** `api-uploads-mirror` keeps Media Library `API Uploads/` and `public/uploads/api_uploads/` in sync; `syncLeadDocumentsToDisk` delegates to mirror; Business Loan payloads validated via `utils/validate-business-loan.ts`; CM record edit (`/admin/content-manager/.../loan-application/{documentId}`) mounts custom **`LoanApplicationEditForm`** (native CM fields hidden) — funnel sections + frontend widget parity via **`src/shared/loan-form/field-schema.ts`** + **`FormFieldControl`**
- **[src/admin/LoanForm/](src/admin/LoanForm/)** — Admin loan form UI (`LoanFormSections`, `loanAppAdminApi.ts` CM saves). **Do not send loan-app `status` at top level on CM POST/PUT** — Strapi v5 reserves `status` for draft/published; schema default `Pending` applies on create.
- **[src/admin/LeadViewDashboard/](src/admin/LeadViewDashboard/)** — Lead View overlay on loan-application CM list when `sessionStorage.currentLeadId` is set; inline edits use same **`LoanFormSections`** / **`FormFieldControl`** as CM edit
- **[src/shared/loan-form/](src/shared/loan-form/)** — Shared loan form field schema (`getFieldsForFunnel`, `getAppSteps`, `getAdminLoanFormDisplayData`, `getAdminLoanFormSaveBase`, `isStaleLoanFormPrefill`), India state/district data, widget metadata (importable from Strapi admin). Admin UI passes `{ ignoreShowWhen: true }` so conditional fields stay visible when empty/null. Saved funnel `form_data` is shown after reload (completed Live Run / public submit is not blanked when activity fetch misses `LOAN_APP_SUBMITTED`).
- **[src/api/bureau-data-extraction/](src/api/bureau-data-extraction/)** — Bureau PDF extraction (`POST /api/cibil-report-summaries/extract`; reads `public/uploads/api_uploads/`)
- **[src/api/lender-master/](src/api/lender-master/)** — Lender master registry + zip coverage + scoring catalog (`lenders-catalog`, `zip-code`, `lender-scoring-criteria`)
- **[Data-Import-Manager/](Data-Import-Manager/)** — CSV bulk import (`/data-import-manager` UI + `npm run import:zipcodes` → `zip_codes_to_lenders`; datasets under `table/`)
- **[src/api/personal-loan-eligibility/](src/api/personal-loan-eligibility/)** — PL eligibility thresholds + 19-step matching engine (`matched-lenders` / `evaluate`; file audit in `logs/personal-loan/pl-eligibility/<leadId>-<Name>_YYYY-MM-DD.log`)
- **[src/api/personal-loan-scoring-criteria/](src/api/personal-loan-scoring-criteria/)** — PL scoring/ranking engine (`score` / `rank`; loads `api::lender-master.lender-scoring-criteria`; file audit in `logs/personal-loan/pl-scoring/<leadId>-<Name>_YYYY-MM-DD.log`)
- **[docs/personal-loan-scoring-criteria/](docs/personal-loan-scoring-criteria/)** — PL scoring criteria, formulas, seed data, API contracts
- **[docs/Personal-Loan-Eligibility.md](docs/Personal-Loan-Eligibility.md)** — PL eligibility rules, logging, AI Match → `/lenders`
- **[docs/Python-Integration-Bureau-Data-Extraction.md](docs/Python-Integration-Bureau-Data-Extraction.md)** — `.venv` setup and extraction runbook
- **[docs/Lender-Master.md](docs/Lender-Master.md)** — Lender Master module reference

## Notes

- Strapi admin panel requires advisor to have `advisorStatus: 'Approved'` before admin account is created
- Strapi's dev-only guided tour is kept off (`STRAPI_GUIDED_TOUR.enabled = false` in localStorage, set by [`injectEarlyCSS.ts`](src/admin/bootstrap/injectEarlyCSS.ts) before React renders). Its full-screen layer (z-index 10) blocks the Content Manager sidebar, and custom overlays (z-index 999) hide its popup
- The frontend and backend must be running simultaneously for full local development
- Strapi v5 uses the newer `db.query()` API for direct database access (used in bootstrap logic)
- Next.js `reactStrictMode` is intentionally disabled (`false`) — be aware when debugging React component lifecycle issues
- Server Actions are configured with `allowedOrigins: ['scalex.local', 'localhost:3000']`
- Staff/Banker assignment uses Strapi admin user IDs (not advisor collection IDs)
- `lead-remark` is a flat record per lead (not an array) — remarks are appended text blobs, not individual comment objects
- The deprecated `lender` collection (`lenders` table) has been removed; the public `/lenders` page and all lender data now read from `lenders-catalog` inside **`lender-master`** (UID `api::lender-master.lenders-catalog`). The `lenders` table is dropped via a migration — the old `name`/`interestRateOffer`/`matchPercentage`/`applyUrl`/`logo` display fields no longer exist, the page now shows `lenderName`/`lenderType`/`lenderCode`
- **[database/migrations/](database/migrations/)** — Schema migration history
- The `lenders-page` / `lenders-catalog-page` single type (CMS copy for the `/lenders` page header) has been removed entirely, table `lenders_catalog_page` dropped. The `/lenders` page header text is now hardcoded ("Matched Lenders" / "Based on your application...") in `frontend/src/app/lenders/page.tsx`
- The `lenders-catalog`, `zip-code`, and `lender-scoring-criteria` collections live under the **`lender-master`** API folder (UIDs `api::lender-master.lenders-catalog`, `api::lender-master.zip-code`, `api::lender-master.lender-scoring-criteria`), not top-level `src/api/lenders-catalog/` / `src/api/zip-code/` / `src/api/personal-loan-scoring-criteria/content-types/` paths
- The `cibil-report-summary` collection lives under the **`bureau-data-extraction`** API folder (UID `api::bureau-data-extraction.cibil-report-summary`), not a top-level `src/api/cibil-report-summary/` path
- Bureau extraction auto-triggers when `cibil_report.pdf` lands in `public/uploads/api_uploads/` or Media Library `API Uploads/` (mirror + `syncLeadDocumentsToDisk`); PL scoring and BL scoring run after A.1 eligibility in `matched-lenders` pipeline

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships. Rebuild code with `graphify update .`, then refresh navigation with `graphify export wiki` (`graphify-out/wiki/index.md`). Cursor loads the same steps from [`.cursor/rules/graphify.mdc`](.cursor/rules/graphify.mdc).

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost). Doc-only edits are not picked up by that command.
