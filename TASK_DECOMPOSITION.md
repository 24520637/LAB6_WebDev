# HW1 - Homework 1 capstone work breakdown

**UIT - VNUHCM / S3T | #JusticeForHimassTanVuu Media Social Platform | Branch HW1**

Branch `HW1` extends the verified `EX-3` baseline (`src/`, `server/`, `shared/`, `tests/`, `agent/`) into the complete Homework 1 full-stack capstone. Plan first in `docs(hw1)`, then commit the backend stories and realtime publisher in `feat(api)`, then commit the frontend Stories carousel and optimistic evidence upload experience in `feat(feed)`, and record verified HW1 draft failures with exact correction hashes in the final `docs(audit)` commit.

## T41 - HW1 rules, WBS and prompt governance

**Acceptance and commit** - `docs(hw1)` updates `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md` in English with short hyphens in prose and repo-grounded references.

### T41.1 - Consolidate HW1 contracts and task breakdown

- **Scope and dependencies** - Shared. `EX-3` baseline.
- **Files and work** - Update `PROJECT_RULES.md` with Homework 1 capstone requirements, append work packages `T41` through `T45` in `TASK_DECOMPOSITION.md`, and write the HW1 master WBS prompt plus standalone subtask prompts in `AI_PROMPTS.md`.
- **Test and expected result** - Inspect all three Markdown files to confirm English text, no long dashes (`--`, em-dash, or en-dash) in prose, and matching task IDs across `TASK_DECOMPOSITION.md` and `AI_PROMPTS.md`.

## T42 - Backend incident stories and Pusher delta publisher

**Acceptance and commit** - `feat(api)` adds a Mongoose 8 `Story` model, authenticated `POST /api/v2/stories`, live stories in `GET /api/v2/posts`, and a zero-dependency server-side Pusher REST publisher triggered on mutations, verified by Vitest.

### T42.1 - Define shared story validation and Mongoose 8 Story repository

- **Scope and dependencies** - Backend. T41.1.
- **Files and work** - Add `storyInputSchema` to `shared/media.ts` (trimmed title 1 to 140 characters). Create `server/stories.ts` defining a strict Mongoose 8 `Story` schema with `timestamps: true`, `{ createdAt: -1, _id: -1 }` compound index, `.lean()` read queries, and a `Stories` repository interface.
- **Test and expected result** - Run `npm test`. Schema unit tests verify `strict: 'throw'`, `timestamps: true`, the `{ createdAt: -1, _id: -1 }` index, and rejection of unknown fields.

### T42.2 - Implement signed Pusher REST delta publisher

- **Scope and dependencies** - Backend. T42.1.
- **Files and work** - Create `server/realtime.ts` implementing a `RealtimePublisher` interface (`publishPostCreated`, `publishPostUpdated`, `publishStoryCreated`) and a Pusher HTTP REST API client signed with Node `crypto` (MD5 body digest + HMAC-SHA256 query signature) targeting `evidence-feed`. Provide a clean no-op publisher when server Pusher credentials are omitted. Add server-only `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, and `PUSHER_CLUSTER` keys to `.env.example`. Add focused unit tests in `server/realtime.test.ts`.
- **Test and expected result** - Run `npm test`. Unit tests verify signed Pusher REST URLs, HMAC signature determinism, payload JSON structure, non-blocking error handling, and clean no-op behavior when unconfigured.

### T42.3 - Wire live stories and realtime events into Express 5 API

- **Scope and dependencies** - Backend. T42.1, T42.2.
- **Files and work** - Update `server/app.ts` and `server/index.ts` to inject `stories` and optional `realtime` services. Serve real stories from `GET /api/v2/posts`. Add `POST /api/v2/stories` behind the Firebase Bearer token guard and moderator claim check (returning 401 when unauthenticated, 403 when non-moderator, 400 on invalid title, 201 on success). Broadcast `post-created`, `post-updated`, and `story-created` events after persistence without failing the HTTP response if realtime delivery fails. Extend `server/app.test.ts` with full coverage for 401, 403, 400, 201, and realtime publish assertions.
- **Test and expected result** - Run `npm run typecheck` and `npm test`. All HTTP contract tests pass with 401/403/400/500 coverage and verified realtime dispatch calls.

## T43 - Interactive Stories carousel and optimistic upload feed

**Acceptance and commit** - `feat(feed)` upgrades `StoriesStrip` into an accessible incident Stories carousel, implements dynamic optimistic post updates with progress and rollback during native `FormData` upload, and updates `README.md`.

### T43.1 - Upgrade StoriesStrip into an accessible incident Stories carousel

- **Scope and dependencies** - Frontend. T41.1.
- **Files and work** - Update `src/FeedSections.tsx` and `src/styles.css` to render `StoriesStrip` as an accessible `region` carousel (`aria-roledescription="carousel"`) with a horizontal snap track, semantic native `<button>` controls for `Previous story` and `Next story` with disabled boundary states, and selectable incident story items (`aria-pressed`) that announce the selected incident milestone in a status region. Keep zero horizontal page overflow at 375 px viewport width.
- **Test and expected result** - Run `npm run test:e2e`. Playwright verifies carousel controls, keyboard navigation, active story selection, zero axe WCAG 2.2 AA violations, and `scrollWidth === 375` on narrow viewports.

### T43.2 - Implement dynamic optimistic updates with rollback and Pusher deduplication

- **Scope and dependencies** - Frontend. T43.1.
- **Files and work** - Extend `src/feed.ts` with an `OptimisticPostProps` state representation and pure helpers (`beginOptimisticPost`, `settleOptimisticPost`, `rollbackOptimisticPost`) that prepend a pending optimistic post card with local preview URL and upload progress, replace it cleanly when the persisted post arrives (whether from HTTP finalization or an early Pusher `post-created` delta), and remove it cleanly on error or abort while revoking object URLs to prevent memory leaks. Wire `src/EvidenceUploadForm.tsx`, `src/FeedSections.tsx`, `src/App.tsx`, and `src/styles.css` so the pending card displays live upload status (`aria-busy="true"`) and disables mutations until confirmed. Add unit regressions in `src/feed.test.ts` and `src/lifecycle.test.tsx`.
- **Test and expected result** - Run `npm test`. Unit tests verify optimistic insertion, progress updates, replacement on server confirmation, deduplication if Pusher delivers the post first, and full rollback plus object URL revocation on error or `AbortController` cancel.

### T43.3 - Update E2E upload coverage and architecture README

- **Scope and dependencies** - Frontend and docs. T43.1, T43.2.
- **Files and work** - Update `tests/direct-upload.spec.ts` to verify that submitting evidence immediately renders an optimistic uploading post card alongside the progress bar, replaces it with the confirmed persisted post once storage and finalization complete, and rolls back cleanly when an upload fails or is cancelled. Extend `tests/exercises.spec.ts` for Stories carousel keyboard interaction. Update `README.md` to document Homework 1 architecture, endpoints, optimistic upload flow, and Pusher server configuration.
- **Test and expected result** - Run `npm run build` and `npm run test:e2e`. All Playwright suites pass with zero console warnings, zero errors, and zero axe violations.

## T44 - Full verification gates

**Acceptance and commit** - Every automated gate passes locally before publishing `HW1`.

### T44.1 - Execute typecheck, lint, unit, audit, build and Playwright E2E gates

- **Scope and dependencies** - Shared. T42.3, T43.3.
- **Files and work** - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run audit:workspace`, `npm run build`, and `npm run test:e2e`. Check all Markdown documents for English consistency and short-hyphen formatting.
- **Test and expected result** - All six command gates exit with code 0, zero TypeScript or ESLint errors, zero MCP audit findings, and zero Playwright failures.

## T45 - AI failure audit and HW1 branch publication

**Acceptance and commit** - `docs(audit)` records at least three real HW1 draft failures with exact correction hashes, then publishes `HW1` to GitHub.

### T45.1 - Record verified HW1 AI failures and push branch HW1

- **Scope and dependencies** - Shared. T44.1.
- **Files and work** - Append the HW1 section to `AI_FAILURE_AUDIT.md` with at least three reproduced defects from HW1 development, each containing date, original prompt, AI-generated code, detection method, architectural root cause, manual fix, retest verification, and exact correction commit hash. Push branch `HW1` to `origin`.
- **Test and expected result** - Run `git status -sb`, `git log --oneline -n 6`, and `git ls-remote origin HW1`. The working tree is clean, atomic commits are ordered logically (`docs(hw1)`, `feat(api)`, `feat(feed)`, `docs(audit)`), and remote `HW1` matches local `HEAD`.
