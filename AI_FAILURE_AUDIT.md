# HW1 - AI Failure Audit

## HW1 - Homework 1 capstone failures

These three defects were reproduced and verified on December 31, 2026 during Homework 1 implementation on branch `HW1`. Each entry pairs the original task prompt in [AI_PROMPTS.md](AI_PROMPTS.md) with the defective draft, detection method, architectural root cause, manual fix, retest verification, and verified correction commit hash.

### 1. Uncaught Pusher publish rejection turned persisted HTTP 201 mutations into HTTP 500

- **Original prompt** - T42.3 in [AI_PROMPTS.md](AI_PROMPTS.md) requested broadcasting `post-created`, `post-updated`, and `story-created` events after MongoDB persistence without failing the HTTP response if realtime delivery fails.
- **AI-generated code** - `await realtime.publishStoryCreated(saved); res.status(201).json(saved);` in `server/app.ts` (and the same unguarded `await` in `POST /api/v2/posts` and `PATCH /api/v2/posts/:id/verification`).
- **Detection** - `server/app.test.ts` stubbed `realtime.publishStoryCreated.mockRejectedValueOnce(new Error('Pusher timeout'))` and expected HTTP `201`. Express 5 native async error forwarding caught the rejected promise and returned HTTP `500` with `{ error: 'The service could not complete the request.' }`.
- **Root cause** - Coupling best-effort Pusher REST fan-out directly into the primary Express 5 async chain caused transient third-party delivery failures to mask an already persisted MongoDB write.
- **Correction** - Guard each realtime dispatch with `.catch(() => {})` (`await realtime.publishStoryCreated(saved).catch(() => {});`) so the HTTP mutation still completes with `201` or `200` after persistence while keeping tests deterministic.
- **Retest** - `npm test` passed `server/app.test.ts` (9/9 tests) confirming HTTP `201` on a rejected Pusher publish alongside verified `publishStoryCreated` invocation. Correction commit `4a283bd`.

### 2. Settling an optimistic post in place duplicated an item already delivered by Pusher

- **Original prompt** - T43.2 in [AI_PROMPTS.md](AI_PROMPTS.md) requested dynamic optimistic updates that settle cleanly into the confirmed persisted post and deduplicate if a Pusher `post-created` event arrives before HTTP finalization resolves.
- **AI-generated code** - `return posts.map((item) => item._id === optimisticId ? confirmed : item);` in `settleOptimisticPost` inside `src/feed.ts`.
- **Detection** - `src/feed.test.ts` simulated a realtime `post-created` delta arriving first via `mergePost(progressing, post)` followed by `settleOptimisticPost(withRealtime, 'optimistic-1', post)`. The resulting list contained two entries with the same `post._id`, failing the `toEqual([post, other])` assertion and breaking React's unique `key={post._id}` invariant.
- **Root cause** - Replacing `optimisticId` in place assumed `confirmed._id` was not already present in the feed state, ignoring the concurrent race between Pusher WebSocket delivery and HTTP finalization.
- **Correction** - Filter out `optimisticId` first (`const withoutOptimistic = posts.filter((item) => item._id !== optimisticId);`) and delegate to `mergePost(withoutOptimistic, confirmed)` so duplicates collapse to a single canonical record.
- **Retest** - `npm test` passed `src/feed.test.ts` (3/3 tests), confirming optimistic insertion, progress updates, Pusher-first deduplication, and rollback. Correction commit `0759fa3`.

### 3. Optimistic preview blob URL leaked on failed uploads and exposed dead links

- **Original prompt** - T43.2 and T43.3 in [AI_PROMPTS.md](AI_PROMPTS.md) required cleaning up local preview URLs on error or cancellation, rolling back the optimistic card on storage failure, and keeping pending cards non-interactive until confirmed.
- **AI-generated code** - `const previewUrl = URL.createObjectURL(file);` in `src/EvidenceUploadForm.tsx` without a `finally` revocation block, combined with `<a href={post.imageUrl}><img ... /></a>` unconditionally wrapping `blob:` preview URLs in `src/FeedSections.tsx`.
- **Detection** - Reviewing failure and cancellation paths alongside the new HTTP `500` rollback E2E scenario in `tests/direct-upload.spec.ts` revealed that failed or aborted uploads never revoked their `blob:` object URL and exposed unpersisted local links on pending cards.
- **Root cause** - Object URL lifecycle management was tied only to the happy path instead of `try/finally`, and `PostCard` treated temporary `blob:` preview strings identically to verified HTTPS CDN URLs.
- **Correction** - Revoke `previewUrl` unconditionally in `finally` inside `src/EvidenceUploadForm.tsx`, call `onOptimisticRollback(optimisticId)` on error or abort, disable action buttons on optimistic cards, and render optimistic previews as plain `<img>` elements without an external `<a href>` wrapper in `src/FeedSections.tsx`.
- **Retest** - `npm run test:e2e` passed all 6 Playwright specs, including `uploads evidence directly and publishes only after storage succeeds` and `rolls back the optimistic evidence card when direct storage upload fails`, with zero console warnings and zero axe WCAG 2.2 AA violations. Correction commit `0759fa3`.
