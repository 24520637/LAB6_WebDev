# HW4 - AI Prompt Record

## HW4 master prompt - Generate the Homework 4 WBS

> Read `AGENTS.md`, `PROJECT_RULES.md`, `server/app.ts`, `src/FeedSections.tsx`, and `.env.example` in this repository. Extend `TASK_DECOMPOSITION.md` with work packages `T71` through `T73` for Homework 4 (Signed Media Social Platform: Cloudinary 3600s TTL signing route and `EvidencePostCard` WCAG 2.2 AA component) on branch `HW4`. Write in English with short hyphens (`-`) only.
>
> Cover:
> 1. **T71 - HW4 rules and planning.** Document the Cloudinary signing contract and `EvidencePostCard` specification in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`.
> 2. **T72 - Cloudinary signing route and EvidencePostCard.** Implement `server/routes/cloudinarySign.ts` (`POST /api/v2/media/sign-cloudinary` behind Firebase Bearer token guard with `ttl: 3600` and server-only secret) and `src/components/EvidencePostCard.tsx` (lazy-loaded image preview, semantic `<button aria-pressed>`, zero console artifacts), with full Vitest and Playwright coverage.
> 3. **T73 - Verification and AI failure audit.** Run all CI gates, verify Lighthouse accessibility >= 95, record three HW4 failures in `AI_FAILURE_AUDIT.md`, and push `HW4`.

## HW4 subtask execution prompts

### T71.1 - Define HW4 Cloudinary signing and EvidencePostCard plan

> **Prerequisites and files** - `HW1` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Record HW4 rules, WBS, and master prompt in English with short hyphens only.
>
> **Verification** - Review Markdown files for short hyphens and repo-grounded contracts.

### T72.1 - Implement Express 5 POST /api/v2/media/sign-cloudinary with 3600s TTL

> **Prerequisites and files** - T71.1. Add `server/routes/cloudinarySign.ts`, `server/cloudinarySign.test.ts`, and edit `server/app.ts`, `.env.example`, and `README.md`.
>
> **Implementation** - Mount `POST /api/v2/media/sign-cloudinary` behind the Firebase Bearer token guard returning HTTP 401 when unauthenticated, signing `folder` and `timestamp` with server-only `CLOUDINARY_API_SECRET` and returning `ttl: 3600`.
>
> **Verification** - Run `npx vitest run server/cloudinarySign.test.ts`.

### T72.2 - Extract WCAG 2.2 AA EvidencePostCard component and tests

> **Prerequisites and files** - T72.1. Add `src/components/EvidencePostCard.tsx`, `src/components/EvidencePostCard.test.tsx`, and edit `src/FeedSections.tsx`.
>
> **Implementation** - Extract `EvidencePostCard` with `key={post._id}`, native `loading="lazy"` image preview, semantic `<button aria-pressed>` controls, and zero console debugging artifacts.
>
> **Verification** - Run `npx vitest run src/components/EvidencePostCard.test.tsx` and `npm run audit:workspace`.

### T73.1 - Record verified HW4 failures and push branch HW4

> **Prerequisites and files** - T72.2. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Record three verified HW4 failures with exact correction hashes in `AI_FAILURE_AUDIT.md` and push `HW4`.
>
> **Verification** - Run `git status -sb` and `git ls-remote origin HW4`.
