# HW1 - AI Prompt Record

## HW1 master prompt - Generate the Homework 1 WBS

> Read `PROJECT_RULES.md`, `AGENTS.md`, `README.md`, `shared/media.ts`, `server/app.ts`, `server/posts.ts`, `src/App.tsx`, `src/FeedSections.tsx`, `src/EvidenceUploadForm.tsx`, `src/feed.ts`, and `src/usePusherDelta.ts` in this repository. Extend `TASK_DECOMPOSITION.md` with a detailed, concrete work breakdown structure (work packages `T41` through `T45`) for Homework 1 (#JusticeForHimassTanVuu Media Social Platform) on branch `HW1`. Produce the plan and rules updates first, without implementing code yet. Write everything in English and use only short hyphens (`-`) for punctuation in prose.
>
> Inspect the existing `EX-3` baseline and identify every gap required to deliver the full Homework 1 capstone:
>
> 1. **T41 - HW1 rules, WBS and prompt governance.** Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md` so every rule, API contract, and task prompt references the repository files directly.
> 2. **T42 - Backend incident stories and Pusher delta publisher.** Add a strict Mongoose 8 `Story` schema (`server/stories.ts`) with `timestamps: true`, `{ createdAt: -1, _id: -1 }` indexing, and `.lean()` read queries. Serve live stories from `GET /api/v2/posts` and add an authenticated moderator-only `POST /api/v2/stories` endpoint behind the existing Firebase v10+ Bearer token guard (returning 401 when unauthenticated, 403 when non-moderator, 400 on invalid input). Add a zero-dependency server-side Pusher REST publisher (`server/realtime.ts`) signed with Node `crypto` that broadcasts `post-created`, `post-updated`, and `story-created` events on `evidence-feed` when server-only Pusher credentials are configured.
> 3. **T43 - Interactive Stories carousel and optimistic upload feed.** Upgrade `StoriesStrip` in `src/FeedSections.tsx` into a WCAG 2.2 AA compliant horizontal incident Stories carousel with semantic `<button>` previous/next controls, selectable milestones with `aria-pressed`, and zero horizontal overflow at 375 px. Add dynamic optimistic post updates to `src/feed.ts`, `src/EvidenceUploadForm.tsx`, `src/FeedSections.tsx`, and `src/App.tsx` so uploading displays an immediate pending card with real-time progress bar, replaces it seamlessly with the confirmed persisted post (handling early Pusher deltas without duplicates), and rolls back cleanly with object URL cleanup on error or cancellation.
> 4. **T44 - Full verification gates.** Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run audit:workspace`, `npm run build`, and `npm run test:e2e`, ensuring zero warnings, zero console errors, and zero axe WCAG 2.2 AA violations.
> 5. **T45 - AI failure audit and HW1 branch publication.** Document at least three reproduced HW1 AI failures in `AI_FAILURE_AUDIT.md` with original prompt, buggy excerpt, detection method, architectural root cause, manual fix, retest result, and exact correction commit hash. Organize commits atomically and push branch `HW1`.

## HW1 subtask execution prompts

### T41.1 - Consolidate HW1 contracts and planning documents

> **Prerequisites and files** - `EX-3` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Add the Homework 1 capstone rules section to `PROJECT_RULES.md` covering React 19 strict mode, Zod v4 input validation, WCAG 2.2 AA Stories carousel and post cards, native `FormData` upload with progress and optimistic updates, Pusher delta sync with cleanup, Express 5 + Mongoose 8 backend schemas, `POST /api/v2/media/sign`, Firebase v10+ Bearer auth returning 401, and zero legacy debt. Append work packages `T41` through `T45` to `TASK_DECOMPOSITION.md` and record the HW1 master WBS prompt in `AI_PROMPTS.md`. Keep all prose in English with short hyphens only.
>
> **Verification** - Review `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md` to confirm English prose, short hyphens only, and clear repository-grounded contracts.

### T42.1 - Define shared story validation and Mongoose 8 Story repository

> **Prerequisites and files** - T41.1. Edit `shared/media.ts` and add `server/stories.ts`.
>
> **Implementation** - Follow the strict Zod v4 style in `shared/media.ts` to export `storyInputSchema` validating a strict object with a trimmed `title` between 1 and 140 characters. Follow the Mongoose 8 pattern in `server/posts.ts` to create `server/stories.ts` with a `Story` model using `{ strict: 'throw', timestamps: true, bufferCommands: false }` and a `{ createdAt: -1, _id: -1 }` index. Implement a `Stories` repository interface (`list` using `.lean()` sorted newest-first limited to 50 items, and `create`) returning `StoryProps` compatible with `src/feed.ts`.
>
> **Verification** - Run `npm run typecheck` and add schema unit tests in `server/app.test.ts` verifying `strict: 'throw'`, `timestamps: true`, the `{ createdAt: -1, _id: -1 }` index, and unknown field rejection.

### T42.2 - Implement signed Pusher REST delta publisher

> **Prerequisites and files** - T42.1. Add `server/realtime.ts`, `server/realtime.test.ts`, and update `.env.example`.
>
> **Implementation** - Define a `RealtimePublisher` interface in `server/realtime.ts` with `publishPostCreated(post)`, `publishPostUpdated(post)`, and `publishStoryCreated(story)`. Implement a Pusher HTTP REST API publisher using native `fetch` and Node `node:crypto` (MD5 `body_md5` and HMAC-SHA256 `auth_signature` over sorted query parameters) targeting channel `evidence-feed` with a short `AbortSignal.timeout(5000)`. Export a `noopRealtime` fallback for local or unconfigured environments. Document server-only `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, and `PUSHER_CLUSTER` in `.env.example` without any `VITE_` prefix.
>
> **Verification** - Run `npm test`. In `server/realtime.test.ts`, stub `fetch` and verify the signed request URL, canonical HMAC-SHA256 query signature, JSON payload shape (`name`, `channel`, `data`), graceful handling of HTTP 500 or network timeouts, and zero network calls from `noopRealtime`.

### T42.3 - Wire live stories and realtime events into Express 5 API

> **Prerequisites and files** - T42.1 and T42.2. Edit `server/app.ts`, `server/index.ts`, and `server/app.test.ts`.
>
> **Implementation** - Extend `createApi` in `server/app.ts` to accept `stories` and `realtime` (defaulting to `noopRealtime`). Update `GET /api/v2/posts` to return `{ posts, stories }` from the repositories using `Promise.all`. Add `POST /api/v2/stories` after the Firebase Bearer auth middleware, requiring `moderator === true` (returning 403 otherwise) and validating the body with `storyInputSchema` (returning 400 on error and 201 with the saved story on success). Call `realtime.publishPostCreated`, `realtime.publishPostUpdated`, and `realtime.publishStoryCreated` after successful persistence, catching realtime errors so HTTP mutations remain resilient. Update `server/index.ts` to initialize `Story.init()` and configure `createPusherRealtime` when optional Pusher server variables are set.
>
> **Verification** - Run `npm run typecheck` and `npm test`. Verify in `server/app.test.ts` that `POST /api/v2/stories` returns 401 without a valid Bearer token, 403 for non-moderators, 400 for empty or oversized titles, and 201 for moderators; verify `GET /api/v2/posts` returns stories; and verify realtime publish callbacks fire on post creation, post verification, and story creation without failing HTTP responses if the publisher rejects.

### T43.1 - Upgrade StoriesStrip into an accessible incident Stories carousel

> **Prerequisites and files** - T41.1. Edit `src/FeedSections.tsx`, `src/styles.css`, and `tests/exercises.spec.ts`.
>
> **Implementation** - Refactor `StoriesStrip` in `src/FeedSections.tsx` into a WCAG 2.2 AA incident Stories carousel (`aria-roledescription="carousel"`, `aria-labelledby="stories-heading"`). Provide semantic native `<button>` controls (`Previous story` and `Next story`) that step through incidents and disable cleanly at start and end boundaries, plus selectable story buttons with `aria-pressed` showing the active incident timestamp and summary in a status line. Style the horizontal track in `src/styles.css` using CSS scroll-snap and responsive widths so desktop and 375 px narrow viewports have zero document-level horizontal overflow.
>
> **Verification** - Run `npm run typecheck`, `npm run audit:workspace`, and `npm run test:e2e`. Verify keyboard stepping with Next and Previous buttons, active selection state, zero axe WCAG 2.2 AA violations, and `document.documentElement.scrollWidth === 375` on mobile viewport.

### T43.2 - Implement dynamic optimistic updates with rollback and Pusher deduplication

> **Prerequisites and files** - T43.1. Edit `src/feed.ts`, `src/EvidenceUploadForm.tsx`, `src/FeedSections.tsx`, `src/App.tsx`, `src/styles.css`, and `src/feed.test.ts`.
>
> **Implementation** - Extend `src/feed.ts` with `FeedPostProps` and pure state transition helpers: `beginOptimisticPost` prepends a pending post with a temporary client ID (`optimistic-...`), local `blob:` preview URL, and uploading status; `settleOptimisticPost` replaces the temporary entry with the server-confirmed `PostProps` and deduplicates if a Pusher `post-created` event already inserted that server `_id`; `rollbackOptimisticPost` removes the temporary entry on failure or abort. Update `EvidenceUploadForm` to create the local preview URL, trigger optimistic insertion on submit, report live progress to both the form `<progress>` bar and optimistic card, settle on success, roll back on error or cancel, and always revoke the object URL in `finally`. Disable post actions on pending optimistic cards and mark them with `aria-busy="true"` and an uploading badge.
>
> **Verification** - Run `npm test`. In `src/feed.test.ts`, test optimistic insertion, progress updates, replacement on confirmation, deduplication when Pusher delivers the confirmed post before HTTP finalization settles, and rollback on failure.

### T43.3 - Update E2E upload coverage and architecture README

> **Prerequisites and files** - T43.1 and T43.2. Edit `tests/direct-upload.spec.ts` and `README.md`.
>
> **Implementation** - Update `tests/direct-upload.spec.ts` to assert that during the in-flight R2 PUT request, an optimistic uploading article appears immediately alongside the progress bar, transitions smoothly into the confirmed server article on finalization, and rolls back cleanly with an error status when storage returns HTTP 500. Update `README.md` with Homework 1 architecture, endpoints, optimistic upload lifecycle, and server Pusher configuration.
>
> **Verification** - Run `npm run build` and `npm run test:e2e`. Expect all Playwright tests to pass with zero console warnings or errors and zero axe WCAG 2.2 AA violations.

### T44.1 - Execute full verification gates

> **Prerequisites and files** - T42.3 and T43.3. Repository root.
>
> **Implementation** - Run the full local CI matrix: `npm run typecheck`, `npm run lint`, `npm test`, `npm run audit:workspace`, `npm run build`, and `npm run test:e2e`. Verify that all Markdown documentation uses English and short hyphens (`-`) in prose and contains zero secrets or retired legacy APIs.
>
> **Verification** - Confirm every command exits with status 0 and capture the exact pass counts for the final summary.

### T45.1 - Record verified HW1 AI failures and publish branch HW1

> **Prerequisites and files** - T44.1. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Append at least three real HW1 draft defects encountered and fixed during Homework 1 implementation to `AI_FAILURE_AUDIT.md`, documenting the date, prompt reference, faulty AI code excerpt, detection method, architectural root cause, manual fix, retest verification, and exact correction commit hash. Push `HW1` without modifying earlier exercise branches.
>
> **Verification** - Run `git status -sb`, `git log --oneline -n 10`, and `git ls-remote origin HW1`. Expect a clean working tree, atomic commits, and matching local and remote `HW1` heads.
