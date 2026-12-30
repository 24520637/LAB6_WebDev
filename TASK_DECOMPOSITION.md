# HW4 - Signed Media Social Platform Code Contract work breakdown

**UIT - VNUHCM / S3T | Cloudinary Signed Direct Upload & EvidencePostCard | Branch HW4**

## T71 - HW4 rules and planning

### T71.1 - Define HW4 Cloudinary signing and EvidencePostCard plan

- **Files and work** - Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
- **Test and expected result** - English prose with short hyphens only.

## T72 - Signed Cloudinary endpoint and EvidencePostCard component

### T72.1 - Implement Express 5 POST /api/v2/media/sign-cloudinary with 3600s TTL

- **Files and work** - Add `server/routes/cloudinarySign.ts`, `server/cloudinarySign.test.ts`, update `server/app.ts`, `.env.example`, and `README.md`. Protect with Firebase Bearer auth (401 on missing/invalid token) and sign parameters (`folder: 'evidence-feed'`, `timestamp`) with server-only secret and `ttl: 3600`.
- **Test and expected result** - `npx vitest run server/cloudinarySign.test.ts` passes 401, signature determinism, and 3600s TTL assertions.

### T72.2 - Extract WCAG 2.2 AA EvidencePostCard component and tests

- **Files and work** - Add `src/components/EvidencePostCard.tsx`, `src/components/EvidencePostCard.test.tsx`, and wire into `src/FeedSections.tsx`.
- **Test and expected result** - Vitest and Playwright verify lazy-loaded media preview, semantic `aria-pressed` states, zero console warnings, and Lighthouse accessibility >= 95.

## T73 - HW4 verification and audit

### T73.1 - Record verified HW4 failures and push branch HW4

- **Files and work** - Append three reproduced HW4 failures with exact commit hashes to `AI_FAILURE_AUDIT.md` and push `HW4`.
- **Test and expected result** - Clean working tree and matching local and remote `HW4` heads.
