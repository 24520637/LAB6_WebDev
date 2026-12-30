# Lab 6 project rules

UIT - VNUHCM / S3T. This handbook consolidates the supplied Part 1 and Part 2 rules summary, the supplied Exercise 0.1 and 0.2 images, and compatible personal rules from the Lab 5 project. The complete deck and the full Part 2 Slide 23 contract were not supplied. The protocol and dependency versions below are course requirements for their respective tasks.

## Git and AI governance

- Maintain root AGENTS.md in the AAIF convention. Nested instructions can specialize root guidance in a monorepo. Keep AI_FAILURE_AUDIT.md, .env.example, an architecture README, and an atomic Git history.
- Record every verified AI hallucination or faulty draft with the date and context, original prompt, exact fragment or API, how it was detected, architectural root cause, correction, verification, and verified correction commit hash. Include at least three real entries for this submission. The audit is worth 15% of the lab grade.
- Inspect before editing. Define contracts before implementation, make focused changes, verify behavior independently, and distinguish tests, assumptions, and live integration evidence. Do not fake success, omit errors, or log secrets or personal data.
- Never commit credentials, private keys, or real .env files. Ignore them. Use VITE_* only for settings intended to be public. Keep Firebase Admin, R2, S3, Cloudinary and Pusher signing secrets server-side. Do not use retired *.herokuapp.com endpoints.

## React, TypeScript and the evidence feed

- Use React 19 createRoot from react-dom/client, strict TypeScript, function components, and Zod v4 runtime contracts, including credentials and registration. Use modular Firebase v10 or later. Own a stable auth observer with cleanup. Typing in a form must not resubscribe.
- Use a native dialog, useId and linked labels, native form onSubmit, semantic landmarks and headings, keyboard-visible focus, and accessible status/error feedback. Target WCAG 2.2 AA and Lighthouse at least 95. Check responsive layouts and reserve image space for meaningful assets.
- Ship typed PostProps and StoryProps with StoriesStrip, EvidenceUploadForm and PostStream. Use stable key={post._id}, immutable state updates, and real Like, Verify and Share buttons with a dynamic aria-label and aria-pressed. Remove clickable divisions and console calls in JSX.
- Use native browser FormData and allow the browser to set the multipart boundary. Reject empty or oversized media and file types outside image/jpeg, image/png and image/webp before requesting signing. The maximum is 5 MiB.
- Validate Pusher event data and apply deltas by _id. Prepend new posts and avoid refetching the feed for every event. Release the channel and client with unbind_all(), unsubscribe() and disconnect(). Cancel obsolete requests and handle stale responses.
- Use const by default. Avoid var, implicit globals, keypress/keyCode/which, inline HTML event attributes, raw HTML injection, eval, blocking window.alert, in-place state mutations, unstable keys, and needless synchronous layout work. Prefer text rendering, semantic HTML and scoped CSS. Keep Hooks at the top level and effect dependencies accurate.

## Backend and storage

- Use Express 5 with native async error forwarding. Use Mongoose 8 with timestamps: true, an index on { createdAt: -1 }, and lean() for read-only queries.
- Authenticate mutations with a Firebase v10+ Bearer token guard. Respond with 401 for invalid or missing tokens. Enforce moderator authorization server-side for verification.
- Prefer signed direct uploads to Cloudflare R2 or AWS S3, using a short-lived presigned PUT URL (for example 120 to 300 seconds) bound to ContentType. Cloudinary signed uploads are allowed with a maximum signature lifetime of 3600 seconds. Keep heavy media bytes off the Node API. Verify the actual asset and ownership before publication.
- When using Multer, require at least 2.3.0 under the supplied course policy for GHSA-qvfw-j98x-7q72. Enforce size limits and inspect magic bytes at the trusted boundary.

## Sprint 2 requirements for EX-1

- Use `POST /api/v2/media/sign` with Firebase Bearer authentication and strict JSON metadata validation. Return 401 for missing or invalid tokens and 400 for invalid MIME types or declared sizes above 5 MiB.
- Bind the presigned PUT to the image content type and enforce a lifetime no longer than 300 seconds. Keep storage credentials and ticket signing secrets in server-only environment variables.
- Show real transfer progress in the React `ImageUpload` component. Stream the image directly to storage. Finalize through authenticated `POST /api/v2/posts` with caption and verified CDN URL metadata.
- Persist `authorUid`, `mediaUrl`, and `caption` via a strict Mongoose 8 schema. Enable timestamps and a newest-first compound index with an ID tie-breaker.
- Use Multer 2.5 or later on EX-1 for the bounded avatar exception. Inspect file signatures and keep the evidence path on presigned storage.

## MCP and agent loops

- For MCP v2 under the course specification dated 2026-07-28, use @modelcontextprotocol/server and zod/v4. Call server.registerTool() with inputSchema and outputSchema. Return structuredContent for typed results and { isError: true, content: [...] } for recoverable tool errors.
- For stdio, keep stdout exclusively for JSON-RPC and send all diagnostics to stderr with console.error. For Streamable HTTP, bind to 127.0.0.1 and validate Origin, returning 403 for a mismatch.
- Bound every ToolLoopAgent with stopWhen, for example isStepCount(15) or isStepCount(20). Gate file and state mutations through toolApproval, for example { applyPatch: 'user-approval' }.
- Exercises 2.1 and 2.2 on EX-2 use the same local QA workflow. The custom MCP server exposes read-only component inspection. Keep browser tools on a disposable local sample page. Console, request and trace evidence informs UI review. Only an explicitly approved, reviewed source replacement can write a component file.

## Gates, retired APIs and assessment

- Require passing GitHub Actions checks before merge. Run TypeScript with zero errors, ESLint, Vitest with 401, 500, timeout and AbortController scenarios, and Playwright E2E tests.
- Retired patterns include ReactDOM.render, gridfs-stream, multer-gridfs-storage, Mongoose 5 error-first callbacks and useNewUrlParser/useUnifiedTopology flags, Firebase v8 namespaced APIs, MUI v4 makeStyles, Create React App, Node form-data imports in browsers, and *.herokuapp.com endpoints.
- The Part 1 overview assigns 20% to each of Homeworks 1 to 3. Live defense has three 60-second phases: explain architecture and security without AI, debug an injected fault with AI and independent verification, and defend the PR or diff from first principles.

## EX-3 verification and evidence

- Root AGENTS.md defines setup, commands, shared boundaries and PR review. Scoped AGENTS.md files refine instructions for frontend, server and agent code.
- Run TypeScript, ESLint, Vitest and Playwright on pushes and pull requests. Exercise the defensive MCP audits on the repository and test intentional defects in temporary fixtures with synthetic values.
- Publish structured MCP findings containing stable rule IDs and file locations. Do not emit source lines, credential values or absolute developer paths.
- Treat career figures as dated observations with a defined survey population or measurement basis. Verify numerical claims against primary sources before quoting them.

## Homework 1 capstone requirements for HW1

- Deliver the full-stack #JusticeForHimassTanVuu Media Social Platform on branch HW1, building on the repository baseline in `src/`, `server/`, and `shared/`.
- Use React 19 `createRoot`, TypeScript strict mode, and Zod v4 runtime validation across all user inputs, including authentication, evidence uploads, and incident story submissions.
- Provide an interactive incident Stories carousel in `StoriesStrip` with accessible previous and next navigation controls, keyboard usability, and WCAG 2.2 AA compliance across desktop and narrow viewports.
- Provide WCAG 2.2 AA compliant post cards in `PostStream` with semantic `<button>` controls, dynamic `aria-label` and `aria-pressed` states, stable `key={post._id}`, and zero browser console warnings or errors.
- Implement a native browser `FormData` upload interface in `EvidenceUploadForm` and `ImageUpload` displaying real-time upload progress bars and dynamic optimistic updates with clean rollback on cancellation or error and deduplication against incoming realtime events.
- Maintain clean delta-sync Pusher subscriptions in `usePusherDelta` with automatic cleanup (`unbind_all()`, `unsubscribe()`, `disconnect()`) and `_id` duplicate prevention, paired with a server-side Pusher REST publisher in `server/realtime.ts` using server-only credentials.
- Serve Express 5 routes backed by Mongoose 8 `Post` and `Story` schemas with `timestamps: true`, `{ createdAt: -1, _id: -1 }` indexes, and `.lean()` read queries.
- Expose `POST /api/v2/media/sign` for short-lived Cloudflare R2 or AWS S3 presigned PUT URLs (TTL at most 300 seconds, locked `Content-Type`) and protect all mutation routes (`POST /api/v2/media/sign`, `POST /api/v2/posts`, `PATCH /api/v2/posts/:id/verification`, `POST /api/v2/stories`, `POST /api/v2/media/avatar`) with Firebase v10+ Bearer token authentication returning HTTP 401 on missing or invalid tokens.
- Maintain zero legacy debt: no GridFS libraries, no `*.herokuapp.com` endpoints, no `ReactDOM.render`, no Node `form-data` in client bundles, and no secrets in tracked files or `VITE_*` variables.
- Keep all project documentation in English using short hyphens (`-`) in prose, record standalone prompts in `AI_PROMPTS.md`, and log at least three verified HW1 AI failures with correction commit hashes in `AI_FAILURE_AUDIT.md`.

## Homework 2 capstone requirements for HW2

- Build a custom Web-Dev MCP Server (`agent/hw2-mcp.ts`) on branch `HW2` using `@modelcontextprotocol/server` and `zod/v4` targeting MCP `2026-07-28`.
- Expose three typed MCP tools via `server.registerTool()` with `inputSchema`, `outputSchema`, and `structuredContent`: `scan_env_secrets` (read-only), `audit_wcag_route` (read-only Playwright accessibility route audit), and `propose_a11y_patch` (mutating unified diff proposal strictly gated behind human approval).
- Build a bounded `ToolLoopAgent` controller (`agent/hw2-agent.ts`) enforcing `stopWhen: isStepCount(15)` and `toolApproval: { propose_a11y_patch: 'user-approval' }` so zero files are modified autonomously.
- Enforce transport security: stdio diagnostics go strictly to `stderr` (`console.error`), and Streamable HTTP binds to `127.0.0.1` and validates `Origin` (HTTP 403 on mismatch).

## Homework 5 capstone requirements for HW5

- Implement `mcp-dev-agent/tools/auditWcag.ts` exposing `registerWcagTool(server)` for `audit_wcag_route` (`readOnlyHint: true`) backed by headless Playwright accessibility tree inspection (`ariaSnapshot()`) restricted to loopback routes and returning `structuredContent: { violationCount, violations }`.
- Enforce the explicit 3-tool safety and permission contract in `mcp-dev-agent/tools/permissionContract.ts`: `scan_env_secrets` (`readOnlyHint: true`, autonomous allowed), `audit_wcag_route` (`readOnlyHint: true`, autonomous allowed), and `propose_a11y_patch` (`readOnlyHint: false`, blocked from autonomous execution, requiring `toolApproval: 'user-approval'`).
- Verify real Playwright accessibility snapshot violation detection against a local HTML fixture and log at least three verified HW5 failures in `AI_FAILURE_AUDIT.md`.
