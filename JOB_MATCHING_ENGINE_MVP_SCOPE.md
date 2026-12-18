# Job Matching Engine — MVP Scope

**Purpose:** turn the existing portfolio application into a demonstrably functional, secure, and deployable MVP without rebuilding it. This is an audit and proposal; it does not authorize implementation or an authentication rewrite.

## Audit checklist

Status key: **Complete** = verified working; **Partial** = implemented but incomplete or unverified; **Missing** = not implemented. This checklist reflects repository inspection only; no application flows or tests were run during this audit. Therefore, code-present items remain Partial until verified at runtime.

### Application features

- [ ] **Partial** — User registration with password hashing; runtime flow and validation need verification.
- [ ] **Partial** — Login and JWT issuance; runtime flow, expiry behavior, and secret configuration need verification.
- [ ] **Partial** — Protected frontend routes and API middleware; server authorization needs broader tests.
- [ ] **Partial** — Account profile read/update; email validation, uniqueness race handling, and runtime behavior need verification.
- [ ] **Partial** — Public job listing and detail pages backed by PostgreSQL.
- [ ] **Partial** — Job title, location, type, salary, and company filtering; query validation and behavior need verification.
- [ ] **Partial** — Pagination; lacks explicit stable ordering and needs edge-case verification.
- [ ] **Partial** — Job relevance scoring; currently coarse, unexplained, and applied after pagination.
- [ ] **Missing** — Persisted user qualifications and job-matching preferences.
- [ ] **Partial** — Save/unsave jobs and saved-jobs listing; code and unique key exist, but flows/isolation need verification.
- [ ] **Partial** — User-owned job create/edit/delete; policy for who may post publicly is unresolved and runtime authorization needs verification.
- [ ] **Missing** — Functional job application flow; current button is a placeholder alert.
- [ ] **Missing** — Job skills in the database/API; the detail UI expects them but schema and seed data do not provide them.
- [ ] **Partial** — PostgreSQL seed data; seed script exists, but clean-database execution is unverified.

### Production readiness

- [ ] **Partial** — Input validation; some manual checks exist, but coverage and consistency are incomplete.
- [ ] **Partial** — API error handling and logging; generic errors exist, with no centralized contract or structured logging.
- [ ] **Missing** — Authentication rate limiting.
- [ ] **Partial** — Authentication security; bcrypt and JWT checks exist, but token storage, lifecycle, and hardening decisions remain.
- [ ] **Partial** — Database migrations; migration files and deploy command exist, but clean bootstrap/deployment are unverified.
- [ ] **Partial** — Automated testing; database helper tests exist, but core application behavior lacks coverage and no tests were run for this audit.
- [ ] **Missing** — CI workflow for builds, lint, and tests.
- [ ] **Partial** — Docker support; a backend Dockerfile exists, but production hardening and image execution are unverified.
- [ ] **Partial** — Deployment configuration; Render blueprint exists, while Vercel setup and end-to-end deployment are unverified.
- [ ] **Partial** — Health checks; liveness and database readiness endpoints exist, but deployment uses the liveness endpoint and behavior is unverified.
- [ ] **Partial** — Environment configuration; backend example exists, frontend API URL is configurable, but complete setup documentation is missing.
- [ ] **Missing** — Documented end-to-end local setup, clean database bootstrap, and release smoke-test procedure.
- [ ] **Missing** — Verified deployed user journey from registration/search through saving and revisiting a job.

## 1. Executive summary

The repository is a real full-stack application, not a blank starter: it has React/TypeScript screens, an Express/TypeScript API, PostgreSQL/Prisma persistence, custom JWT authentication with bcrypt password hashing, saved jobs, job ownership, matching helpers, seed data, a Render service definition, and a backend Dockerfile.

The central product promise is only partly delivered. Search filters and pages public jobs, then scores the jobs on that page. It does not yet store a user's qualifications/preferences, and ranking therefore reflects the current search inputs rather than a persistent personalized profile. The present scorer is not a fit score: it uses title, location, type, and salary, has coarse exact/partial rules, and cannot explain a result. The detail page advertises a score and skills, but skills are not in the Prisma model and the apply action is a placeholder.

**Recommended MVP:** preserve the current stack and custom auth for now; finish a transparent, deterministic search-to-match flow; keep public job browsing, details, saved jobs, and account management; make filtering precede ranking; paginate after ranking; persist a minimal profile of qualifications/preferences; test and secure the API; and document repeatable database setup and deployment. Start with seeded PostgreSQL job records; do not hard-code job data into frontend components. Defer live job-board ingestion and third-party auth until there is evidence they are needed.

**Estimated effort:** roughly 4–7 focused weeks for one junior developer, assuming the current app runs and deployment credentials are available. The estimate is a planning range, not a promise; the current implementation needs to be exercised before the size of the fixes is known.

## 2. Current application architecture

| Area | Observed in repository | Notes |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7 | `frontend/src` separates pages, components, context, services, types, and config. |
| API | Node.js, Express 5, TypeScript | Jobs routes are mounted at `/jobs`; auth routes at `/auth`. |
| Data | PostgreSQL and Prisma 7 with the `@prisma/adapter-pg` driver adapter | Schema defines `User`, `Job`, `SavedJob`, and `Role`. Migrations exist. |
| Authentication | Custom HS256 JWT bearer token; bcrypt hash at cost 10 | Token expiry is one day. Browser keeps token in `localStorage`. |
| Hosting/deploy | Render blueprint for API, Vercel URL appears in CORS default, Neon-specific DB URL handling | Vercel setup is implied/configured but there is no Vercel config in the file list reviewed. |
| Containers | Backend Dockerfile, Node 22 base | No compose/dev-container file observed. |
| Tests/quality | Backend `node:test` tests for database URL/retry helpers; frontend ESLint script | No route, auth, matching, component, or browser-flow tests observed. No root test/build orchestration. |

The main data path is browser fetch → Express route → Prisma → PostgreSQL. There is no separate matching service, queue, or search index; none is necessary at MVP scale.

## 3. Existing feature audit

Audit is based on reading the repository. “Present” means code exists; it is not a claim that every flow has been run against a live database or deployment.

| Capability | Status | Evidence and gap |
|---|---|---|
| Registration/login | **Implemented, needs hardening/verification** | `/auth/register` hashes with bcrypt; `/auth/login` issues a one-day JWT. Email is normalized. Input validation is manual and basic. |
| Current account/profile | **Implemented, partial** | `/auth/me` reads and patches name/email/password; current password required for credential changes. Email syntax is not validated server-side; concurrent email uniqueness errors are not mapped cleanly. No delete-account flow. |
| Protected routes | **Implemented** | React `ProtectedRoute` gates client pages; API middleware verifies HS256 and positive integer user ID. API authorization remains the real boundary. |
| Job records/details | **Implemented** | Prisma-backed public list/detail plus create/update/delete routes. Optional description/location and salary are supported. |
| Job ownership | **Implemented, access policy incomplete** | Each logged-in user can create and mutate their own jobs. `Role.ADMIN` exists but is not used in route policy. No public/admin moderation workflow. |
| Search filters | **Partially implemented** | Public list filters title substring, location substring, exact type, minimum salary, and exact company. Title is not a general keyword search; salary has only a lower bound. No validation of filter ranges/lengths. |
| Pagination | **Partially implemented** | API uses page and fixed limit 10, count and offset. Page is weakly validated. No deterministic `orderBy` on search results; pages can drift. |
| Matching/ranking | **Partially implemented** | Helpers score title, location, type, salary. API filters in SQL, fetches one 10-row page, then ranks only that page. Search values are reused as preferences. No qualifications/preferences model, no `matchedCriteria`, and no documented scoring contract. |
| Saved jobs | **Implemented** | `SavedJob` composite primary key prevents duplicate pairs; save uses upsert and unsave is user-scoped delete. User's saved jobs are persisted. |
| User job dashboard | **Implemented** | Page loads owned and saved jobs; owner-scoped edit/delete API operations. Both collections load together, so a failure in either makes the dashboard fail. |
| Job application | **Missing** | Detail-page “Apply Now” only displays an alert. External application URLs/status are not modeled. Do not imply application tracking in MVP. |
| Job skills | **Missing/inconsistent** | Detail UI expects optional `skills`, but `Job` schema/API/seed data do not define them. Either model skills as part of the matching MVP or remove the unsupported display. |
| Seed data | **Implemented** | `backend/prisma/seed.mjs` seeds 25 records only when jobs table is empty. It creates public jobs with no owner. Sample data lacks explicit skills/qualification fields. |
| Environment config | **Partially implemented** | Backend `.env.example`; `DATABASE_URL`, `JWT_SECRET`, CORS and retry knobs. Frontend reads `VITE_API_URL`, no frontend env example found. JWT secret is warned at start but auth fails later. |
| Deploy/health | **Partially implemented** | Render blueprint runs migrations before deploy and checks `/ping`; API also has `/health/ready` with database check. Render uses liveness path rather than DB readiness. |
| Migrations | **Implemented, needs release discipline** | Four migrations cover initial schema, ownership, profile, and saved jobs. Prisma deploy command exists. Migration rollback strategy is not documented (Prisma migrations normally need forward fixes). |
| Error handling/logging | **Basic** | Routes return generic 500 and log raw errors with `console.error`; no centralized error middleware, request IDs, structured logger, or operational event context observed. |
| Frontend UX | **Partially implemented** | Search/dashboard have loading/empty/error states. Some pages log errors to console; profile and login/register error handling is uneven. Match explanations absent; detail's apply action misleading. |
| Automated tests | **Minimal** | Five tests for DB URL normalization/retries. No auth, routes, authorization, matching, pagination, saved-job, or frontend interaction tests observed. |
| CI/CD | **Missing in repository** | No GitHub Actions workflow found in listed files. Scripts exist for build/lint/backend helper tests. |

## 4. Technical debt and risks

### Correctness and product risks

- **Ranking occurs after pagination.** The highest-scoring item may be on a later page. Apply filters first, then score the complete filtered candidate set at current scale, then sort deterministically and paginate; alternatively use a database-compatible score/order query if dataset size later requires it.
- **No preference profile.** The `User` schema only has name, email, password, role, and timestamps. Add only fields needed for a concrete matching demo; avoid a large résumé schema.
- **Score is hard to interpret.** The weights (title 5, location 3, type 2, salary 4) are inline in the route. Missing salary is mapped to zero, and salary score uses 0 both for no preference and below threshold. The UI cannot explain the result.
- **Salary model is underspecified.** A single integer cannot represent a range, hourly versus annual pay, currency, or missing/undisclosed salary cleanly. For MVP explicitly define salary as annual USD or defer salary matching; do not silently compare unlike amounts.
- **Catalog lacks job provenance and lifecycle.** Public jobs may be seeded or user-created; there is no source URL, expiration, or moderation. Records can become stale. Define seeded/demo data as such and provide a manageable source for a pilot.
- **Apply and skills controls overstate capability.** Remove/rename unsupported controls or implement the backing model and behavior.

### Security and API risks

- **JWT in localStorage is exposed to successful script injection.** For an MVP, either keep it with a documented XSS-conscious approach and mitigate injection, or move to secure, HttpOnly, SameSite cookies with CSRF protections. The cookie choice changes CORS/credentials and requires careful deploy testing.
- **No rate limits observed.** Registration/login can be brute-forced or abused. Add a small targeted limit on auth endpoints before public release.
- **Validation is hand-written and inconsistent.** Validate object shape, email, lengths, enum values, integer bounds, pagination, and malformed JSON centrally or with small validation helpers. Do not mass-assign role/owner/isPublic from request bodies; current `parseJobInput` allowlists job fields, which is a good pattern to retain.
- **Error logs may contain sensitive context.** Current logs are mostly raw exception objects, not request bodies, but standardize safe logs and avoid tokens, passwords, or connection strings. Map expected Prisma errors to client-safe status codes.
- **Registration allows public users to create public job listings.** This is suitable only if the product intentionally lets users act as employers. For job-seeker MVP, use seed/admin-operated jobs and disable or explicitly gate posting. `Role.ADMIN` exists, but there is no admin authorization middleware.
- **Profile email change race:** pre-checking uniqueness does not remove the database race; handle Prisma unique violation (`P2002`) as 409/400.
- **Body size / HTTP hardening:** JSON body limit, security headers, TLS at proxy, and production error behavior are not explicit. Add modest defaults; avoid a broad security dependency bundle without need.

### Architecture/maintenance risks

- Matching/business rules live inside the Express route. Move scoring and filter parsing into small independently testable functions/modules; keep architecture simple (no microservices).
- `GET /jobs` runs count and page query sequentially and has no order clause; use `Promise.all` where safe and explicit ordering. At the seed scale, ranking in application memory after fetching filtered candidates is fine; measure before adding search infrastructure.
- Frontend repeats fetch/token handling and has a duplicate URL helper that is not used by the search page. A small API client can reduce inconsistent auth/error behavior; no state-management library is needed.
- The dashboard requests two lists but has no retry control. Preserve simple states and expose a retry affordance.
- Seed script only seeds an empty table, so repeated deployment does not reconcile sample edits; acceptable for demo data if documented.
- Docker build uses a placeholder DATABASE_URL to run Prisma generation/build. Confirm it never reaches runtime and document/verify the image build; the image currently installs `openssl` without apt cleanup and runs as root.
- `README.md` describes the product at a high level but lacks complete run, seed, test, deploy, and demo instructions.
- No evidence found of migrations being exercised against a clean database, frontend build/lint being required in CI, or production browser-flow verification.

## 5. Proposed MVP functionality

### Product boundary

The MVP is a job seeker discovery and saved-jobs application. It demonstrates searching, filtering out unacceptable jobs, ranking remaining jobs by an explainable fit score, and revisiting saved listings. Use realistic records stored in PostgreSQL and a clearly labeled sample catalog. Do not scrape external job sites or claim that users can apply through the product.

### Matching contract

1. **Preferences/qualifications:** store a small, explicitly scoped profile: target role keywords, desired location or remote preference, employment types, minimum annual salary (if salary semantics are agreed), and a short list of skills. Keep nullable/optional criteria genuinely optional.
2. **Hard filters first:** exclude jobs failing user-selected must-have filters (for example allowed type, location policy, minimum salary). Make it clear in UI which criteria are hard filters vs ranking preferences. Never rank a job back into results after it fails a filter.
3. **Rank eligible jobs:** calculate normalized criterion scores for title/keywords, location, type, salary, and skills only where both sides have data. Define weights and normalization in one module. Omit unavailable criteria from both numerator and denominator so missing data does not automatically mean zero fit. Return a bounded score (e.g. 0–100) and criterion contributions/matched reasons.
4. **Stable order/pagination:** sort by score descending, then posted/created date descending, then ID ascending. Filter → score → sort → paginate. Use a modest page size and cap page input.
5. **Explain and validate quality:** show “Why it matches” such as title, skills, location/type criteria. Unit-test known examples (excellent fit, partial fit, hard-filter exclusion, missing data, ties). Run a small manually reviewed relevance set and tune only from observed examples; do not claim an ML model.

For the initial portfolio scope, fetching and scoring all SQL-filtered candidate rows in memory is acceptable only while the seeded dataset is small (hundreds/low thousands). Add bounded query candidate retrieval or database ranking once the dataset/latency justifies it. Do not fetch the entire public catalog without filters indefinitely.

## 6. Recommended authentication architecture

### Current custom JWT

The current implementation is serviceable for a portfolio MVP: passwords are bcrypt-hashed, login errors are generic, JWT algorithm is pinned to HS256, expiration is set, and middleware checks the user ID claim. Keep it initially to show that you understand the flow, but harden and test it. JWTs are bearer credentials, revocation is not immediate, and localStorage makes theft possible after XSS. Missing capabilities include password reset, email verification, refresh/revocation, multi-factor auth, and abuse protection.

### Alternatives

| Option | Advantages | Tradeoffs/costs | Integration impact |
|---|---|---|---|
| **Keep custom JWT (recommended for this MVP)** | No auth migration/service dependency; fits existing API and user model; useful learning evidence; no per-user provider bill | You own password lifecycle, secure token storage, abuse defenses, secret rotation, recovery/verification if needed. Security mistakes become your responsibility. | Low: harden middleware/input handling, decide token transport, add tests/rate limits. |
| **AWS Cognito** | Managed user pools, hosted flows, recovery/MFA options, JWT/JWKS ecosystem; scales without implementing password system | AWS concepts and configuration add learning/deployment burden; hosted UI customization and local development can feel heavier; pricing depends on active users/features and must be checked for chosen region/tier | Medium/high: frontend auth flow changes; API must verify issuer/audience/signature via JWKS; link Cognito subject to app user; test CORS/callback URLs. |
| **Firebase Authentication** | Fast setup, established SDKs, useful sign-in providers and managed account flows | Adds Google/Firebase dependency; pricing/limits depend on provider/features; API must verify ID tokens; data identity must map to local user/preferences | Medium: frontend SDK and login flow changes; backend token verification and project config; map provider UID to app user. |
| **Other hosted provider (e.g. Auth0/Clerk)** | Convenient hosted authentication, recovery/social login, dashboards | Additional provider lock-in/configuration and plan pricing; portfolio demonstrates integration more than auth implementation | Medium: browser flow plus API JWT verification and local user mapping. |

**Recommendation:** do not replace authentication now. Keep custom auth during MVP, add validation, auth rate limiting, authorization tests, secret management, and an explicit decision on localStorage versus HttpOnly cookie storage. If this will handle real public users or needs recovery/verification/MFA, compare managed providers again before launch. A managed provider does not eliminate API authorization requirements.

**Approval required:** choose token storage strategy before changing auth transport; choose custom versus provider before any migration. No migration is included in this proposal.

## 7. Database requirements

### Current schema

- `User`: ID, optional first/last name, unique email, password hash, role, timestamps.
- `Job`: title, company, optional location and salary, type, optional description, optional owner, timestamps, public flag.
- `SavedJob`: user/job relation, timestamp, composite key `(userId, jobId)`, cascade deletion.
- `Role`: `USER` and `ADMIN`.

### Proposed changes (only after field semantics are approved)

- Add a one-to-one `JobSeekerProfile` or a small set of preference fields linked to `User`; keep preferences distinct from account identity. Store title keywords, location/remote preference, employment type preferences, salary minimum with agreed period/currency, and skills.
- Add a `skills` representation to jobs if skills are an MVP match criterion. A PostgreSQL string array is simplest for a demo; a normalized `Skill`/join table is more queryable but brings more schema/UI complexity. Use consistent normalization (trim, case-fold) either way.
- Add job lifecycle/source fields only if needed for stale job handling (e.g. `sourceUrl`, `postedAt`, `expiresAt`); explicitly label seeded jobs rather than inventing live-source data.
- Preserve the unique saved-job composite key and cascade behavior. Add indexes based on actual query shape: public/created time, type, location, salary as appropriate. Case-insensitive substring matching may not use ordinary indexes efficiently; do not add trigram/full-text indexes until query performance warrants them.
- Use a new forward migration for each schema change; deploy migrations with `prisma migrate deploy`, seed only as an explicit non-production/demo operation, and verify clean database bootstrap.

Do not store résumé files, embeddings, or unbounded profile data in this MVP.

## 8. API requirements

Maintain the existing REST routes where practical. Document the contract and error shape; avoid a rewrite.

| Endpoint group | MVP requirement |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `GET/PATCH /auth/me` | Validate JSON shape, normalized valid email, password policy, and field lengths; generic login failure; never return hash; consistent 400/401/409 errors. Apply rate limits to register/login. |
| `GET /jobs` | Validate allowlisted filters, salary bounds/semantics, page and page size; apply hard filters in SQL; return deterministic score and matched reasons; order and paginate after ranking. Include total count/pages and stable order. Do not expose private jobs. |
| `GET /jobs/:id` | Validate positive integer ID; return public listing only; no score unless caller/preferences are supplied, and avoid inconsistent score between search/detail. |
| `GET /jobs/saved`, `POST/DELETE /jobs/:id/save` | Auth required; user scope derived only from verified token; idempotent save/unsave; duplicate save remains one row; return clear result. |
| `GET /jobs/mine`, `POST /jobs`, `PUT /jobs/:id`, `DELETE /jobs/:id` | Decide whether job seekers may post. For seeker MVP, restrict writes to admin/demo operation or remove posting UI; if user postings remain, document role and ownership rules. Server controls owner/role/public fields. |
| Health | Keep liveness endpoint and use readiness endpoint for DB readiness where supported; do not leak DB details. |

For consistency, use a common client error form such as `{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }`, or retain current shape and document it. Central error middleware is useful but not a prerequisite if route behavior remains consistent. Add a modest JSON body limit and safe request logging.

## 9. Frontend requirements

- Keep current React/Vite/TypeScript/Tailwind architecture; no redesign or state-library addition required.
- Search page: keyword, location, type, and (if semantics approved) minimum salary; distinguish “search filter” from matching preference; show paged ranked results and match reasons. Ensure a changed filter resets the page and actually triggers a new request.
- Detail page: consistent fit explanation, realistic optional fields, and functional save/unsave state. Remove placeholder apply alert or clearly indicate external application link only when such a link exists. Remove unsupported skills section until backed by data.
- Preferences/profile screen: edit minimal qualifications/preferences, with clear optional criteria and validation; avoid conflating those with login/account details.
- Saved jobs: show persisted items after reload/re-login; allow removing; provide useful empty/error/retry states.
- Auth screens: labeled controls, autocomplete hints, loading state, inline client-safe errors; preserve return-to-page after sign-in if useful.
- API calls: centralize token/error handling in a small typed helper if it reduces duplication; do not add a client framework without need.
- Accessibility/responsiveness: keyboard-accessible forms/buttons, visible focus, semantic headings, sufficient status feedback, and narrow-screen layout.
- The UI is complete only when backed by API/data flows; no mock job arrays in production paths.

## 10. Security requirements

P0 release requirements:

- Password hashing retained; never log or return passwords, hashes, JWTs, or DB URLs. Set `JWT_SECRET` from deployment secret storage and fail fast in production if missing.
- Validate and constrain all input server-side; use Prisma parameterized operations; allowlist mutable fields; constrain page size and request body size.
- Enforce authentication and object/role authorization on every private read/write. A React route guard is UX, not security.
- Add auth endpoint rate limiting and safe generic login errors. Decide behavior for account enumeration at registration.
- Configure CORS to exact frontend origins, HTTPS on hosted deployments, and sane security headers. If cookies are chosen, add SameSite/Secure/HttpOnly and CSRF defenses; `credentials: true` alone is not CSRF protection.
- Handle invalid/expired tokens consistently and clear client auth state. Document token revocation limitation if bearer JWT remains.
- Keep production secrets out of Vite frontend variables; only public API URL belongs in `VITE_*`.
- Test IDOR attempts (access/edit/delete another user's listing or saved data) and attempts to elevate role/public status through payload fields.

P1: dependency/security scanning in CI, structured redacted logs, request correlation ID, and a lightweight retention/deletion policy. Avoid making claims of full compliance.

## 11. Testing strategy

Tests are part of the MVP because the portfolio goal explicitly includes testing. Do not treat a green frontend build as proof of feature correctness.

1. **Unit tests (P0):** scoring normalization/weights, hard-filter behavior, missing fields, score bounds, stable ordering, input validators, auth token claim/expiry behavior. Test synthetic examples with expected reasons.
2. **API integration tests (P0):** register/login/me; invalid payloads; public/private visibility; search filters and page totals; score-before-pagination; save idempotency and unsave; cross-user authorization; job CRUD access. Use a dedicated test PostgreSQL database or an isolated ephemeral database with migrations; never point destructive tests at production.
3. **Frontend tests (P1):** primary search and saved-job interactions, loading/error/empty states, auth guard. Add only a minimal testing library/tooling that serves these flows.
4. **End-to-end smoke (P1):** in a preview/staging environment, register a test user, search seeded records, view match explanation, save, and reopen saved list. Avoid flaky dependence on live third-party job feeds.
5. **Manual release check:** clean migration + seed on a fresh DB, responsive browser walkthrough, expired token, and unavailable DB behavior.

Completion means tests run in CI and fail on regression; list the exact command in the README. Keep tests deterministic and avoid asserting arbitrary score values without a documented scoring contract.

## 12. CI/CD and deployment strategy

- **GitHub Actions (P1, but required before calling it production-ready):** on pull request, install locked dependencies with `npm ci`; build backend; run backend tests; build frontend; run frontend lint. Add API integration job against a disposable PostgreSQL service once tests exist. Fail the workflow on any required step.
- **Security/code quality (P1):** enable GitHub Dependabot alerts/updates or equivalent, `npm audit` with a deliberate severity policy, and secret scanning available in repo settings. Do not make unreviewed automated dependency upgrades part of every deploy.
- **Project tracking:** use GitHub Issues/Projects or Jira, whichever the mentor/team already uses. Track each deliverable as an issue with acceptance criteria; Jira is not a technical MVP dependency.
- **Deploy:** Vercel serves frontend; Render runs the API; Neon hosts PostgreSQL. Keep environment values documented by name, not secret values. Set Vite `VITE_API_URL`, backend `DATABASE_URL`, `JWT_SECRET`, exact `CORS_ORIGIN`, and `PORT` as appropriate.
- **Migrations:** deploy forward migrations before serving new app code; have a rollback/forward-fix plan and take/confirm DB backups appropriate to the pilot. Never run seed command automatically in production.
- **Health:** `/ping` is liveness; use `/health/ready` for DB readiness if Render supports the intended semantics. Avoid returning raw errors. Verify graceful termination and DB pool behavior.
- **Docker:** retain Docker for reproducible backend builds if used in deployment/local setup. Before describing it as production-grade, run as non-root, minimize build layers/cleanup, and verify build/start without a real DB secret at image build time. A compose stack is optional, not mandatory.
- **Release smoke:** after deploy, verify health, CORS, login, search, save, and database migration state in a staging/test account.

## 13. P0/P1/P2 prioritization

“Have” means code is present; tasks still require tests and verification.

| Priority | Work | Existing foundation | Definition of done |
|---|---|---|---|
| **P0** | Make current auth/account flows correct and validated | Register/login/me/profile patch, bcrypt/JWT | Server validators and error mapping; secrets fail safely; tests for auth and protected access; documented token-storage decision. |
| **P0** | Define job-seeker vs job-poster product policy | Roles and owner-scoped job CRUD | Public users cannot unexpectedly publish jobs; either disable posting or implement deliberate admin/owner policy and test it. |
| **P0** | Reliable job catalog, details, filters, pagination | Job schema, list/detail routes, UI, seed script | SQL filter contract is validated; explicit order; stable pagination; details and optional values correct; sample jobs are database records. |
| **P0** | Meaningful matching | Scoring helpers and weights exist | Agreed criteria, hard filters before score, score before pagination, explanation returned, deterministic examples tested. |
| **P0** | Minimal persisted preferences/qualifications | Account profile exists, but no preferences | Approved minimal profile model + migration, UI edit/read, and API validation; matching demonstrably changes with it. |
| **P0** | Saved jobs | Schema/routes/dashboard already exist | API authorization, idempotence, cross-user tests; reliable frontend save/remove/persist flow. |
| **P0** | API safety and consistent failure behavior | Manual validation, generic errors, CORS, health endpoints | Field/range validation; safe error contract; no private-field mass assignment; targeted rate limiting; request/body limits. |
| **P0** | Test foundation | DB helper tests and backend scripts | Unit + API integration coverage for matching/auth/jobs/saves; documented test command and isolated DB. |
| **P1** | CI and release gates | Build/lint/test scripts | GitHub Actions runs required builds/lint/tests for PRs; security/secret scanning enabled. |
| **P1** | Deploy docs and production health | Render blueprint, Dockerfile, Neon helper | Fresh-database steps, env docs, migration procedure, readiness checks, smoke test and rollback/forward fix documented. |
| **P1** | UX/accessibility polish | Existing pages and Tailwind | Retry/error/empty states, responsive check, keyboard labels/focus; no fake apply/skills affordances. |
| **P1** | Operational basics | Console logging and readiness route | Safe structured error context/request ID and clear debugging instructions; no sensitive data in logs. |
| **P2** | Live job-feed integrations and freshness automation | None | Add only after source/licensing/refresh needs are known. |
| **P2** | Resume upload/parsing, semantic/AI ranking, embeddings | None | Require evidence and a privacy/quality plan; not needed to prove the core system. |
| **P2** | Applications tracking, alerts, employer dashboards, advanced analytics | Apply placeholder and user-owned job UI exist | Build only if product feedback validates these workflows. |
| **P2** | Advanced geographic search, salary normalization, full-text indexing | Basic contains/equality filters | Add when data scale and user needs justify schema/index complexity. |
| **P2** | Managed auth migration, social login, MFA/password recovery | Existing custom JWT | Revisit if public launch needs lifecycle features beyond responsible custom-auth scope. |

## 14. Implementation roadmap

1. **Baseline (2–3 days):** run frontend/backend; verify fresh DB migration and seed; walk all existing flows; capture actual bugs; choose product policy for job posting, salary units, and matching inputs. No schema redesign before these decisions.
2. **Contract and foundation (3–5 days):** document API/filter/score contract; create validation helpers; establish auth and job integration-test setup; fix deterministic ordering and API error handling; add/verify frontend environment docs.
3. **Catalog and search (4–6 days):** complete validated filters, stable pagination, detail behavior, seeded demo records; decide whether job CRUD is admin-only/removed or retained for users and enforce it server-side.
4. **Preferences and matching (5–8 days):** implement only approved profile fields and migration; extract scoring module; filter first, score and explain, stable sort, paginate; add scoring examples/tests; wire preference editor and result explanation.
5. **Saved jobs and UX completion (2–4 days):** verify save/unsave and ownership; make detail/dashboard state clear; improve retries/loading/errors; remove placeholder/unsupported controls.
6. **Release quality (4–6 days):** CI, security checks, Docker review if used, docs, fresh DB deploy, staging smoke test, security/authorization walkthrough.

Dependencies: settle the user role/product boundary and salary/preference semantics before DB/API work; establish match contract before changing ranking; integration tests need a safe disposable DB; deploy automation depends on stable commands and secrets.

## 15. Production-grade acceptance criteria

| Feature | Frontend completion | Backend/data completion | Security/testing completion |
|---|---|---|---|
| Account | Register/login/logout and account profile work with useful feedback; auth state restores or expires clearly. | Endpoints validate fields; users unique by normalized email; hashed password only; safe update behavior. | Auth tests cover valid/invalid cases, expiry/unauthorized access, uniqueness; rate limit login/register; no secrets in responses/logs. |
| Job catalog/search | Search by approved criteria; list/detail and page state accurate; loading/empty/error/retry states. | PostgreSQL-backed records, seed data, validated hard filters, stable sort and pagination, public visibility. | Integration tests for filters, private records, invalid query, page bounds, no duplicates/missing records across pages. |
| Matching | Score/reasons visible and consistent on result; preferences editable; missing info explained neutrally. | Explicit deterministic formula, hard filters before ranking, optional data handling, score before paginate, efficient bounded query strategy. | Unit cases for high/partial/no fit, missing criteria, ties, filters; API test that best match cannot be stranded on later page. |
| Saved jobs | Save/unsave state and saved list persist after reload; empty/error state. | Composite uniqueness retained; idempotent user-scoped operations; deletion behavior understood. | Two-user tests verify isolation; duplicate-save and repeated-unsave tests pass. |
| Job posting/admin policy | UI only offers actions appropriate to user role. | Server verifies role/ownership; never trusts client owner/role/public fields. | Tests attempt unauthorized create/edit/delete and payload escalation; expected deny response. |
| Profile/preferences | Account and matching preference forms are clear and validated. | Minimal model/migration; fields validated and user-scoped; only selected profile data returned. | Tests cover cross-user access, invalid fields, update behavior, and scoring change. |
| Deployment/operations | Production frontend points to correct API; friendly API-unavailable state. | Migrations deploy, health/readiness behavior clear, logs safe, shutdown works. | CI green; clean DB bootstrap + seed + smoke journey documented; secrets managed outside repo. |

The MVP is accepted only after the critical flows work against a clean database and a deployed/staging environment, not merely after the UI renders.

## 16. Estimated implementation complexity

Estimate assumes one developer familiar with TypeScript, existing code is runnable, and no external job-feed work. Includes implementation and core tests; excludes mentor review turnaround and provider account delays.

| Workstream | Relative complexity | Rough effort |
|---|---:|---:|
| Baseline audit and decisions | Small | 2–3 days |
| Validation, API consistency, auth hardening/rate limits | Medium | 3–5 days |
| Search correctness, pagination and seed/data polish | Medium | 3–5 days |
| Preference schema/API/UI | Medium | 3–5 days |
| Explainable ranking and tests | Medium | 3–5 days |
| Saved-job/authz integration coverage and UI polish | Small/medium | 2–4 days |
| CI, docs, Docker/deploy checks and smoke tests | Medium | 4–6 days |
| **Total** | **Medium** | **About 4–7 focused weeks** |

Cookie-based auth migration, managed provider migration, external job ingestion, resume parsing, or production-grade multi-currency salary modeling are not included and would add scope.

## 17. Outstanding architectural decisions requiring approval

These choices affect schema, API, security, and product behavior. The document intentionally does not choose on your behalf:

1. **Who can create jobs?** The current app lets any logged-in user publish a public job and edit their own listings. Is the MVP a job-seeker-only catalog with admin/demo-managed listings, or a two-sided job board with posting accounts?
2. **What does “qualification” mean for v1?** Recommended small skill list + target titles; should skills be free text/tags, and should title keywords be a list or one text field?
3. **Hard filters vs ranking preferences:** which criteria must exclude a job (location/type/salary) versus only affect score? Avoid treating the same field inconsistently in UI and API.
4. **Salary semantics:** annual USD integer only for MVP, salary range with currency/period, or defer salary matching? Current data/schema cannot distinguish those units.
5. **JWT storage:** retain bearer token in localStorage with focused XSS protections, or move to HttpOnly secure SameSite cookies plus CSRF controls? Cookie storage is safer against token extraction but requires auth/CORS/CSRF changes.
6. **Custom auth vs managed provider:** recommendation is to retain custom JWT for this scope and reevaluate before public scale. Approve a provider migration only if recovery, verification, MFA, or social login is a near-term product need.
7. **Job source/freshness:** seeded illustrative records for portfolio demo, manually maintained pilot catalog, or a specific legal/approved feed? No external source should be scraped by default.
8. **Skills persistence:** are skills central to the differentiator for the first demo? If yes, add skills to job records and profile; otherwise defer and remove the unsupported detail display.
9. **Application behavior:** remove the fake Apply Now alert and use an external `applicationUrl` only when present, or defer all apply behavior?
10. **Deployment scope:** is the goal portfolio demo/staging or a public production launch? This sets the required bar for account recovery, privacy/deletion, monitoring, backup, and security review.

## Why this MVP demonstrates junior software engineering readiness

It asks you to make and explain practical tradeoffs across a full stack: relational schema design and migrations, validated REST endpoints, authentication and object-level authorization, deterministic query/matching behavior, responsive React state, automated tests, CI, container/deployment setup, and safe operational practices. The transparent matching system provides a concrete technical feature you can explain with examples and tests, while keeping scope small enough to finish and defend in an interview.
