# AI failure audit

These defects were reproduced on December 18, 2026. The first Vitest run produced seven passes and the first three failures below. The initial Chrome run surfaced two additional issues. The corrections were explicit code edits made in the same AI-assisted session and verified locally. The task prompts in [AI_PROMPTS.md](AI_PROMPTS.md) restate the original user request as standalone execution prompts.

## 1. Registration accepted an overlong display name

- **Original prompt:** The T03 work-package prompt called for Zod registration validation and tests for overlong names. The current prompt record expands this requirement in T03.2 in [AI_PROMPTS.md](AI_PROMPTS.md).
- **AI-generated code:** `displayName: z.string().trim().min(2, 'Enter at least two characters for your name.'),`
- **Detection:** `src/auth.test.ts` passed an 81-character name to the schema. Vitest received `success: true`, where the test expected `false`.
- **Root cause:** The registration boundary applied a minimum length but omitted the feed contract's maximum. An accepted profile name could fail validation when used as a post author.
- **Correction:** Apply the 80-character maximum to the trimmed display name before calling Firebase.
- **Retest:** The overlong name failed validation and the targeted auth tests passed after the edit. Correction commit `b012bbd`.

## 2. Late initial snapshot undid a live verification update

- **Original prompt:** The T04 work-package prompt required late snapshots to preserve live updates. The current prompt record expands this requirement in T04.3 in [AI_PROMPTS.md](AI_PROMPTS.md).
- **AI-generated code:** `return [...new Map([...current, ...snapshot].map((post) => [post._id, post])).values()];`
- **Detection:** `src/feed.test.ts` merged a live version with `verified: true` into a later snapshot containing the same ID with `verified: false`. The result incorrectly had `verified: false`.
- **Root cause:** Map construction gave the final value for a duplicate ID precedence. The original order treated an older snapshot as newer than the live state.
- **Correction:** Seed the Map with current posts and admit only snapshot IDs that are absent.
- **Retest:** The live flag stayed true, the snapshot-only post was preserved, and the separate repeat-ID test passed. Correction commit `46a38fc`.

## 3. Explicit upload header suppressed the multipart boundary

- **Original prompt:** The T05 work-package prompt delegated multipart Content-Type to the browser. The current prompt record expands this requirement in T05.2 in [AI_PROMPTS.md](AI_PROMPTS.md).
- **AI-generated code:** `return requestJson(uploadUrl, { method: 'POST', headers: { 'Content-Type': 'multipart/form-data' }, body, signal });`
- **Detection:** `src/api.test.ts` constructed a Fetch Request using the actual options. The header was literally `multipart/form-data`, so the boundary assertion failed.
- **Root cause:** The draft used a valid native FormData body but overrode its generated header. The header no longer described the boundary used by the body serializer.
- **Correction:** Omit the manual upload header and let Fetch generate it.
- **Retest:** The generated header contained a boundary. The test decoded the form and verified the image name, MIME and signature. Correction commit `46a38fc`.

## 4. Post action accessible names omitted the visible labels

- **Original prompt:** The T04 work-package prompt requested named native buttons with dynamic pressed states. The current prompt record expands this requirement in T04.2 in [AI_PROMPTS.md](AI_PROMPTS.md).
- **AI-generated code:** `aria-label={(post.verified ? 'Remove verification from' : 'Verify') + ' post by ' + post.author}` on a button with fixed text `Verify`. The timestamp link similarly supplied `aria-label={'Permalink for post by ' + post.author}`.
- **Detection:** The narrow Playwright axe scan reported label-content-name-mismatch on the verified button and both timestamp links.
- **Root cause:** Each aria-label replaced the accessible name derived from visible text. Its phrasing diverged from what users saw and could say aloud.
- **Correction:** Use the same visible action text as the start of each accessible button name and let the timestamp supply its link name.
- **Retest:** Chrome passed the desktop and narrow axe scans, plus keyboard Like and clipboard Share. Correction commit `46a38fc`.

## 5. The app generated a browser resource error on mount

- **Original prompt:** The T02 work-package prompt requested the Vite scaffold, and T06 checked clean browser behavior. The current prompt record expands these requirements in T02.2 in [AI_PROMPTS.md](AI_PROMPTS.md) and T06.2 in [AI_PROMPTS.md](AI_PROMPTS.md).
- **AI-generated code:** The HTML scaffold went directly from `<title>Himass &amp; TanVuu | Evidence Feed</title>` to `</head>` without declaring an icon.
- **Detection:** Playwright captured a 404 console error while mounting the feed in Chrome.
- **Root cause:** With no declared icon, Chrome requested the implicit favicon path, which did not exist in the scaffold.
- **Correction:** Declare a data URL favicon target so no network resource is requested.
- **Retest:** The Playwright console collector received no warnings or errors from the page. Correction commit `46a38fc`.
