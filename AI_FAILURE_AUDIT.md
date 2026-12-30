# HW4 - AI Failure Audit

## HW4 - Signed Media Social Platform Contract failures

These three defects were reproduced and verified on December 31, 2026 during Homework 4 implementation on branch `HW4`.

### 1. Duplicate Cloudinary env placeholder accidentally matched VITE_PUSHER_CLUSTER

- **Original prompt** - T72.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required adding server-only `CLOUDINARY_*` keys to `.env.example` outside the `VITE_` client section.
- **AI-generated code** - Matching `PUSHER_CLUSTER=` in `.env.example` also matched `VITE_PUSHER_CLUSTER=` in the public client block.
- **Detection** - Inspecting the edit report showed two replacements instead of one, placing `CLOUDINARY_API_SECRET=` inside the public browser config section.
- **Root cause** - Non-unique target context in the template edit matched both client and server variable lines.
- **Correction** - Remove the duplicate client-section lines so `CLOUDINARY_*` variables appear strictly under the server-only section.
- **Retest** - `npm run audit:workspace` passed `check_env_leaks` with 0 findings. Correction commit `9ada2e0`.

### 2. Empty JSON body rejected by optional strict Cloudinary request schema

- **Original prompt** - T72.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required `POST /api/v2/media/sign-cloudinary` to default `folder` to `evidence-feed` when no folder is sent.
- **AI-generated code** - Passing `req.body` directly as `{}` into a strict schema expecting a required `folder` field caused HTTP 400 on default calls.
- **Detection** - `server/cloudinarySign.test.ts` sent `{}` and expected HTTP 200 with `folder: 'evidence-feed'`.
- **Root cause** - Failing to default `folder` or normalize an empty JSON body broke zero-argument signing requests.
- **Correction** - Default `folder` to `'evidence-feed'` in `cloudinaryRequestSchema` and normalize empty bodies cleanly.
- **Retest** - `npx vitest run server/cloudinarySign.test.ts` passed 2/2 tests including 401 rejection and deterministic 3600s TTL signing. Correction commit `9ada2e0`.

### 3. Optimistic preview images needed separate rendering from confirmed lazy CDN links

- **Original prompt** - T72.2 in [AI_PROMPTS.md](AI_PROMPTS.md) required `EvidencePostCard` to preserve native `loading="lazy"` on confirmed CDN images without breaking optimistic preview cards.
- **AI-generated code** - Wrapping all `post.imageUrl` values in `<a href={post.imageUrl}><img loading="lazy" /></a>` exposed unpersisted `blob:` URLs as links during upload.
- **Detection** - Reviewing `EvidencePostCard.tsx` against the HW1 optimistic upload contract flagged temporary preview links.
- **Root cause** - Extracting `EvidencePostCard` initially treated confirmed CDN URLs and temporary optimistic previews identically.
- **Correction** - Render confirmed CDN images with `loading="lazy"` and `referrerPolicy="no-referrer"` inside `<a>`, while rendering optimistic previews as plain `<img>` tags.
- **Retest** - `npx vitest run src/components/EvidencePostCard.test.tsx` and `npm run build` passed cleanly. Correction commit `856e994`.
