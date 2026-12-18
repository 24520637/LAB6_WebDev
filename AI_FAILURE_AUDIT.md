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

## EX-1 - Sprint 2 draft failures

These three defects were reproduced on December 18, 2026 while implementing the direct R2 upload and Express API. The corrections were made in the AI-assisted session and independently verified by the recorded checks.

### 1. Blank captions passed into the upload side-effect sequence

- **Prompt reference** - T11.1 and T05.1 in [AI_PROMPTS.md](AI_PROMPTS.md) specify a metadata-only finalization and an early input check.
- **AI-generated code** - `const token = await getToken();` ran before `const metadata = finalizationSchema.parse({ caption, ticket: grant.ticket, mediaUrl: grant.mediaUrl });`. That schema ran after the provider PUT.
- **Detection** - `src/api.test.ts` called the upload function directly with a three-space caption. The test expected no token lookup and recorded one call.
- **Root cause** - UI-level caption checks did not protect the API helper's callers. The helper validated the caption as part of finalization, after starting external work.
- **Correction** - Validate the trimmed caption with the shared schema before obtaining credentials or starting signing. Use the validated caption when constructing the finalization payload.
- **Retest** - `npm test` passed the blank-caption regression, including zero calls to the token getter. Correction commit `6139f6a`.

### 2. Storage cleanup called a Node method on a portable SDK stream type

- **Prompt reference** - T12.1 in [AI_PROMPTS.md](AI_PROMPTS.md) requires a bounded ranged read before publication.
- **AI-generated code** - `prefix.Body?.destroy();`
- **Detection** - `npm run typecheck` reported TS2339. The AWS SDK's response type includes Blob and other portable payload types that do not expose Node's `destroy()`.
- **Root cause** - The draft assumed that a portable SDK payload type had Node-only methods without narrowing it to the implementation used at runtime.
- **Correction** - Narrow the payload to a Node `Readable` before destroying it when the provider response fails the declared range check.
- **Retest** - TypeScript succeeded. The unit test supplied an ordinary Node stream with a full-response status, verified it was destroyed, and confirmed no copy command was issued. Correction commit `a128cbc`.

### 3. A missing multipart boundary returned an internal server error

- **Prompt reference** - T12.3 in [AI_PROMPTS.md](AI_PROMPTS.md) requests route-local Multer, input validation, and controlled responses for rejected avatar uploads.
- **AI-generated code** - `parseAvatar(req, res, (error: unknown) => error ? reject(error) : resolve());`
- **Detection** - The HTTP test in `server/app.test.ts` sent an ordinary multipart request without its required boundary. The response was 500 where the test expected 400.
- **Root cause** - The parser reported a generic malformed-request error. The handler mapped Multer's typed limit errors, leaving ordinary parser errors to the generic internal error response.
- **Correction** - Classify parser-boundary errors in the avatar adapter as sanitized 400 responses while preserving explicit Multer limit errors for 413 or 400 handling.
- **Retest** - The HTTP fixture now receives 400 without a storage call. The oversized file still receives 413 and a signature mismatch still receives 415. Correction commit `a128cbc`.

## EX-2 - Exercises 2.1 and 2.2 draft failures

These defects were reproduced on December 18, 2026 during the MCP and agentic QA exercises.

### 1. The discovery test assumed the wrong response field

- **Prompt reference** - T21.2 in [AI_PROMPTS.md](AI_PROMPTS.md) requests a real modern-protocol discovery test.
- **AI-generated code** - `expect(client.getDiscoverResult()?.protocolVersions).toContain(protocolRevision);`
- **Detection** - The pinned client negotiated the modern era, but Vitest failed because `protocolVersions` was undefined on the discovery result.
- **Root cause** - The draft asserted an assumed field on the response instead of relying on pinned revision negotiation and the client API.
- **Correction and retest** - Pin the 2026-07-28 revision, assert the modern era and discovery result, and perform real tool listing and reading through that connection. The stdio protocol test passed. Correction commit `a8124d0`.

### 2. The MCP client adapter used unsupported SDK surface

- **Prompt reference** - T21.2 and T22.2 require actual SDK transports and a local native Gemini path.
- **AI-generated code** - `new StreamableHTTPClientTransport(url, { redirectPolicy: 'error' })` and `transport.stderr?.resume();`
- **Detection** - TypeScript rejected the redirect policy literal and reported that the exposed stderr type lacks `resume()`.
- **Root cause** - The draft confused the SDK redirect-policy enum with Fetch redirect behavior and assumed the exposed stream was typed as a Node Readable.
- **Correction and retest** - Use the SDK same-origin policy with Fetch redirect set to error and drain stderr via a data listener. The production build, TypeScript and modern HTTP integration passed. Correction commit `a8124d0`.

### 3. DevTools actions omitted their required page ID

- **Prompt reference** - T22.1 requires console, request, and trace evidence from the installed Chrome DevTools MCP server.
- **AI-generated code** - `toolText(client, 'navigate_page', { url: pageUrl, type: 'url' });`
- **Detection** - The first real browser run rejected the call because `pageId` was required and undefined.
- **Root cause** - The installed server uses explicit page routing instead of an implicit selected tab.
- **Correction and retest** - Open the fixed local target with `new_page`, parse the ID returned for that target, and attach it to the page-scoped calls. The observation run collected console, network and both traces. Correction commit `9760fc7`.

### 4. A Vite dev connection polluted the console baseline

- **Prompt reference** - T22.1 asks for actual runtime console evidence from the local sample.
- **AI-generated code** - `createServer({ server: { host: url.hostname, port: Number(url.port), strictPort: true } })`
- **Detection** - The isolated DevTools browser reported a failed Vite HMR WebSocket and a follow-up development-server error.
- **Root cause** - The initial QA target was the dev server. Its HMR traffic depended on a WebSocket outside the restricted browser request pattern.
- **Correction and retest** - Build a static sample with service settings cleared and serve it through preview. The captured sample run recorded no console warnings or errors. Correction commit `9760fc7`.

### 5. The generated QA bundle was linted as source

- **Prompt reference** - T23.1 requires the source lint gate to pass after the evidence workflow.
- **AI-generated code** - `outDir: '.qa-sample'` was added to the build script while the ESLint ignore list still contained only `dist`, `playwright-report`, `test-results` and `coverage`.
- **Detection** - Running lint with the sample present reported 1,517 errors in the generated minified JavaScript.
- **Root cause** - Git ignored the new output directory, but ESLint had its own list of generated directories.
- **Correction and retest** - Add `.qa-sample` to ESLint's ignores and leave real source checks enabled. Lint passed with the sample build still present, followed by 38 passing Vitest tests. Correction commit `9760fc7`.

## EX-3 - Sprint 3 verification failures

These entries describe actual draft failures observed on December 18, 2026. The intentional audit fixtures used synthetic values and were removed after testing.

### 1. The remote-review preflight was inserted in the wrong scope

- **Prompt** - T31.4 in [AI_PROMPTS.md](AI_PROMPTS.md) requests the audit tooling in the QA agent while preserving the approval gate.
- **Faulty AI output** - `const envAudit = auditReportSchema.parse((await callTool(inspector, 'check_env_leaks')).structuredContent);` was inserted inside `requireApproval`. The model setup tried to read `envAudit` from a different function.
- **Detection and cause** - TypeScript reported TS2304 for both `inspector` and `envAudit`. The edit matched the approval function's generic `try` block, where the inspector has not been created.
- **Correction and retest** - Move the environment preflight into `main` after connecting the inspector and before calling either model path. TypeScript passed and the existing fixture-model approval tests passed. Correction commit `6bc6d59`.

### 2. The credential-name rule missed the provider's property spelling

- **Prompt** - T31.2 asks for credential-like literal detection without returning values.
- **Faulty AI output** - The name regex included `secret` and `access_?key_?id` as suffixes, leaving `secretAccessKey` uncovered.
- **Detection and cause** - The temporary-repo test expected four findings and received three. The source was parsed correctly, but the property matcher never considered the signing key's actual name.
- **Correction and retest** - Add the `secret_?access_?key` form. The fixture now reports the line and a stable rule without serializing the synthetic value. Correction commit `6bc6d59`.

### 3. JSON configuration skipped named credential inspection

- **Prompt** - T31.2 asks for local environment and source auditing.
- **Faulty AI output** - `if (!/\.[cm]?[jt]sx?$/i.test(path)) return findings;`
- **Detection and cause** - A temporary `config.json` containing a synthetic `clientSecret` returned zero findings. The initial line scan only recognized provider-specific formats, and the early return excluded structured JSON properties from the named-literal rule.
- **Correction and retest** - Parse JSON configurations with TypeScript's JSON parser and reuse the property visitor. The fixture returns one redacted finding for `config.json`. Correction commit `6bc6d59`.

### 4. The JSX auditor accepted a known toggle without its pressed state

- **Prompt** - T31.3 asks to check semantic actions, naming and pressed-state behavior.
- **Faulty AI output** - The draft guarded state validation with `if (pressed && ...)` and had no check for a missing attribute.
- **Detection and cause** - An explicitly named Verify fixture with no `aria-pressed` generated no finding. The initial checker handled broken attribute values but did not distinguish the lab's known toggle actions from ordinary command buttons.
- **Correction and retest** - Apply a missing-state check to matching feed action names and retain separate validation for malformed values. Regressions pass for both a missing Verify state and valid native actions. Correction commit `6bc6d59`.

### 5. A password fixture looked like a committed credential

- **Prompt** - T31.4 requires the workspace audit to run alongside existing tests.
- **Faulty AI output** - Including test sources in the audit exposed the inherited auth test literal `password: 'valid-password'` as indistinguishable from a named literal credential.
- **Detection and cause** - The workspace command flagged the auth test line while the negative audit fixtures passed. The generic literal has no fixture marker.
- **Correction and retest** - Use an explicitly named `fixture-password` in the auth test. Keep auditing test source for recognizable credential patterns. The clean worktree audit and existing password-schema test both pass. Correction commit `6bc6d59`.
