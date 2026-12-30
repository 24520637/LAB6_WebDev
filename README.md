# Lab 6 | Himass & TanVuu Evidence Feed

UIT - VNUHCM / S3T. Branch HW1 delivers the Homework 1 full-stack #JusticeForHimassTanVuu Media Social Platform on top of the EX-3 baseline.

## Run

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. With no environment settings, the app shows fictional incident records in sample mode. Like is a view-local toggle, Share copies a post permalink, and verification and upload require the configured service. Copy .env.example to .env.local and fill only the public settings to connect your own services.

## Architecture

- **Exercise 0.1** mounts React 19 with createRoot and StrictMode. The session hook owns a single modular Firebase observer per mounted effect and releases it on cleanup. The auth dialog uses native submission, labels linked with useId, and Zod credential and registration contracts.
- **Exercise 0.2** composes StoriesStrip, EvidenceUploadForm and PostStream. React keys use persisted entity IDs. Post and story event payloads are validated with Zod. Pusher events update the relevant entries by ID and have no snapshot network side effect. A delayed initial snapshot cannot overwrite deltas that arrived while it was loading. When the effect closes, it unbinds the channel, unsubscribes it, and disconnects the client.
- **Exercise 1.1** checks size, MIME, and caption before requesting a ticket. `ImageUpload` shows native XMLHttpRequest progress while the browser sends the original File to a signed Cloudflare R2 PUT. The post enters the feed after an authenticated JSON finalization returns it.
- **Exercise 1.2** uses Express 5 async routes and Firebase Admin identity verification. Only a bounded, validated avatar option uses Multer 2.5 in application memory. Mongoose 8 keeps post metadata with timestamps, a unique upload ID and a chronological compound index.
- **Verification** is enabled for sessions with the Firebase custom claim `moderator: true`. The API must enforce that claim on every verification mutation.

## Configure the live API

Copy `.env.example` to `.env.local`. Set `VITE_API_BASE_URL` to the API origin, for example `http://127.0.0.1:3001`. Set `APP_ORIGIN` to the exact browser origin printed by Vite, including host and port. Sample mode remains available with no API origin.

- Enable Firebase email/password sign-in and configure the public web settings. Set the matching server project ID and use Firebase Admin Application Default Credentials. If a local credential file is needed, set its path via `GOOGLE_APPLICATION_CREDENTIALS` and keep the file outside Git. Grant `moderator: true` via trusted Firebase administration for verified-post operations. [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- Use separate R2 buckets in one account. Keep the staging bucket private and enable a CDN custom domain only for the publication bucket. Use a server-scoped object read/write token for those buckets. Set lifecycle expiration on staging `incoming/` objects after one day. The CDN reads `posts/` and `avatars/` assets and should serve image responses with `X-Content-Type-Options: nosniff`.
- Allow the configured browser origin to send PUT to the staging bucket. Allow `Content-Type` and `If-None-Match` in the bucket CORS policy. Use the returned R2 S3 URL exactly. The browser supplies the signed `Content-Length` for the File automatically. [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) [R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/)
- Configure MongoDB with an explicit trusted `mongodb://` URI and SCRAM credentials as applicable. Use TLS for hosted MongoDB. Provide at least 32 random bytes for `UPLOAD_TICKET_SECRET`. Only the public settings in the example use the `VITE_` prefix.

Run the API and frontend in separate terminals.

```sh
npm run dev:api
npm run dev
```

### HTTP contract

- `GET /api/v2/posts` returns the newest 100 posts and newest 50 incident stories. A post exposes `_id`, `author`, `caption`, ISO `createdAt`, `verified` and HTTPS `imageUrl`.
- `POST /api/v2/media/sign` accepts a Bearer token and `{ mime, bytes }` for JPEG, PNG or WebP from 1 byte to 5 MiB. It returns `{ uploadUrl, headers, mediaUrl, ticket }`.
- `POST /api/v2/posts` accepts a Bearer token and `{ caption, mediaUrl, ticket }`. It verifies and publishes the uploaded object, persists the post, broadcasts `post-created`, and returns the saved post. Retries reuse the same post while the ticket remains valid.
- `PATCH /api/v2/posts/:id/verification` accepts a Bearer token with a moderator claim and `{ verified }`. It updates verification, broadcasts `post-updated`, and returns the updated post.
- `POST /api/v2/stories` accepts a Bearer token with a moderator claim and `{ title }`. It persists a Mongoose 8 `Story` document, broadcasts `story-created`, and returns the saved story.
- `POST /api/v2/media/avatar` accepts a Bearer token and one multipart `avatar` file. There is a 256 KiB cap and a four-upload in-process concurrency cap. It returns `{ mediaUrl }` for a valid image signature.

Signing binds the staging URL to the exact MIME and byte count for 120 seconds and requires a create-only PUT. The separate 15-minute finalization ticket binds the object to the Firebase UID. The API compares the caller's CDN URL with its own derived URL, then compares R2 metadata to the ticket and reads at most a 12-byte image prefix. An ETag condition ties that inspection to the storage-side copy. MongoDB persists the resulting CDN URL, caption, author UID and state, with a unique upload ID for retries. Full image decoding and content moderation remain separate concerns. [R2 S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/)

The EX-0 Pusher client remains available for event producers. EX-1 serves an empty stories array in live mode and does not add a Pusher publisher. A successful upload immediately updates the local feed.

### Dependency and verification scope

The course requires Mongoose 8. This branch pins its MongoDB driver to 6.22.0 for the timeout-related fix and restricts startup to standard connection strings with SCRAM if an auth mechanism is explicit. npm still reports the SRV and OIDC driver advisories against this dependency line. The app does not enable those connection modes. Review the dependency requirement before production deployment. [MongoDB SRV advisory](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) [MongoDB OIDC advisory](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) [MongoDB timeout advisory](https://github.com/advisories/GHSA-77w5-j825-v4qm)

Tests use fixture credentials and injected Firebase, R2 transport, and repository substitutes. The signer generates and verifies SigV4 fields locally. Live Cloudflare, Firebase, and MongoDB settings were unavailable, as were the exact reference contracts in Slides 24 and 25.

## Homework 1 (HW1) additions

- **Incident Stories carousel:** `StoriesStrip` renders an accessible horizontal scroll-snap carousel (`aria-roledescription="carousel"`) with semantic `Previous story` and `Next story` buttons, selectable story milestones with `aria-pressed`, and a live status announcement.
- **Optimistic evidence uploads:** Submitting evidence validates the file and caption locally, immediately inserts a pending optimistic card with local preview and live upload percentage, replaces it cleanly on server finalization (deduplicating if a Pusher `post-created` delta arrives first), and rolls back while revoking object URLs on error or cancellation.
- **Live stories and Pusher publisher:** `server/stories.ts` adds a strict Mongoose 8 `Story` model indexed on `{ createdAt: -1, _id: -1 }` with `timestamps: true`. `server/realtime.ts` signs Pusher HTTP REST API requests with Node `crypto` when optional server-only `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, and `PUSHER_CLUSTER` variables are configured.

## Homework 2 (HW2) - Custom Web-Dev MCP Server and QA Agent

- **3-Tool MCP v2 Server (`agent/hw2-mcp.ts`):** Built with `@modelcontextprotocol/server` and `zod/v4` targeting `2026-07-28`. Registers `scan_env_secrets` (`readOnlyHint: true`), `audit_wcag_route` (`readOnlyHint: true`, restricted to loopback URLs), and `propose_a11y_patch` (`readOnlyHint: false`, generates unified diffs with `requiresUserApproval: true`).
- **Transport Security (`agent/hw2-main.ts`):** Run `npm run hw2:mcp:stdio` (all logs routed to `console.error`, pure JSON-RPC on `stdout`) or `npm run hw2:mcp:http` (bound to `127.0.0.1`, returning HTTP 403 on mismatched `Origin` or `Host`).
- **Bounded QA Agent (`agent/hw2-agent.ts`):** Uses `ToolLoopAgent` with `stopWhen: isStepCount(15)` and `toolApproval: { propose_a11y_patch: 'user-approval' }`.

## Homework 5 (HW5) - 3-Tool MCP Dev Agent and Playwright QA Contract

- **Playwright Accessibility Tree Tool (`mcp-dev-agent/tools/auditWcag.ts`):** Exports `registerWcagTool(server)` and `parseA11ySnapshot(ariaSnapshot)` using headless Playwright `page.locator('body').ariaSnapshot()` restricted to loopback routes, returning `structuredContent: { violationCount, violations }`.
- **3-Tool Permission Contract (`mcp-dev-agent/tools/permissionContract.ts`):** Enforces `readOnlyHint: true` (autonomous allowed) for `scan_env_secrets` and `audit_wcag_route`, and `readOnlyHint: false` (`autonomousPolicy: 'blocked'`, `toolApproval: 'user-approval'`) for `propose_a11y_patch`.

## Exercises 2.1 and 2.2

### Custom MCP UI inspector

The split TypeScript v2 server implements the 2026-07-28 protocol. `list_components` enumerates a fixed set of React and CSS files. `read_component` returns validated structured source and its SHA-256 digest. Tool failures are returned as MCP results so the client can recover. Main entry points and dependencies are under `agent/`. [MCP v2 protocol migration](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/migration/support-2026-07-28.md)

- For a stdio host, set its command to `node` and pass arguments `["node_modules/tsx/dist/cli.mjs", "agent/mcp-main.ts", "stdio"]` with this repo as the working directory. Select the 2026-07-28 protocol in the client. The process writes JSON-RPC to stdout and diagnostics to stderr.
- Run `npm run mcp:http` to serve `http://127.0.0.1:4318/mcp`. Set `LAB_MCP_PORT` to change the port. Native clients can omit Origin. For a browser caller, set `LAB_MCP_ORIGIN` to its exact local HTTP origin. A different origin or Host receives 403.

### Browser QA and Gemini

Install a current stable Google Chrome, then run `npm run qa:sample` in one terminal. This creates a fresh production build in the ignored `.qa-sample/` directory with all service settings empty and serves the fictional feed at `http://127.0.0.1:4187/`. Keep it running for either browser QA mode.

- `npm run qa:observe` collects evidence without a model key. Playwright MCP returns the desktop and 375 px accessibility trees. Chrome DevTools MCP records separate load and interaction traces, requested resources, available document metadata and console warnings or errors. The fixed test clicks Like on the disposable sample to produce interaction evidence. Metrics describe this local run. [Playwright MCP configuration](https://playwright.dev/mcp/configuration/options) [Chrome DevTools MCP tool reference](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- Set `GEMINI_API_KEY` in the server-side `.env.local` and run `npm run qa:review` for the bounded AI SDK agent. It uses Gemini with at most 20 model steps. Review sends the local sample evidence and any source it reads to the configured Gemini API. It uses the custom stdio inspector by default. To use HTTP, start the inspector and set `LAB_MCP_HTTP_URL` to its loopback endpoint. Choose a model with `LAB_GEMINI_MODEL`. [AI SDK agents](https://ai-sdk.dev/docs/agents/building-agents)
- If the agent finds a concrete issue, its `applyPatch` tool pauses for developer review. The host displays an exact diff and requires the printed approval phrase in an interactive terminal. A denial or stale source digest leaves the component unchanged. The approved action replaces one unambiguous span in one allowlisted component. Inspect `git diff` and run the project checks after any approved edit.
- With the HTTP inspector running, `npm run qa:gemini-http` uses `@google/genai` directly with its MCP adapter, restricted to the two read-only tools and four remote calls. [Google GenAI MCP integration](https://googleapis.github.io/js-genai/)

The credential-free checks cover both real MCP transports, origin rejection, raw stdout framing, the native Gemini adapter's local discovery and tool calls, and a fixture model exercising the 20-step stop and patch approval. A credentialed Gemini run requires the developer's key. The browser accessibility tree helps inspect semantics. WCAG checks still use the axe and keyboard assertions in the Playwright suite.

## Exercises 3.1 and 3.2

Read the root [AGENTS.md](AGENTS.md) and the applicable scoped instructions in [src](src/AGENTS.md), [server](server/AGENTS.md) or [agent](agent/AGENTS.md). The workflow runs on pushes, pull requests, and merge-queue events. For repository-level merge enforcement, configure the GitHub Actions `verify` job as a required status check on the target branch. [Required status checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

Run `npm run audit:workspace` at the repository root. It invokes `check_env_leaks` and `audit_wcag_buttons` over MCP stdio. Each returns a status, scanned-file count, and redacted findings with locations. Findings or an incomplete audit produce a tool-level `isError` and a nonzero CLI exit. The Vitest suite demonstrates planted defects in temporary Git repositories.

- The environment audit uses Git's tracked and unignored inventory and reports private environment paths without reading their contents. It searches current local source for credential patterns and sensitive literal assignments. Git history, external stores, and dynamic values require separate review.
- The JSX audit checks native button semantics and common naming and toggle issues. Test dynamic names, keyboard access and focus using Playwright. Run `npm run qa:sample` and `npm run qa:observe` for live local Playwright MCP and DevTools evidence.
- The QA model path requires a clean environment audit before remote source review. Model credentials stay in the CLI environment.

See the [2026 career skills brief](docs/CAREER_SKILLS_2026.md) and the [timed live defense guide](docs/LIVE_DEFENSE.md).

## Check

```sh
npm run typecheck
npm run lint
npm test
npm run audit:workspace
npm run build
npx playwright install chromium
npm run test:e2e
```

CI runs these checks on pushes, pull requests and merge-queue events. Automated accessibility checks cover the rendered sample feed and auth dialog. External services require deployment configuration and a live smoke test. The full deck and exact reference implementations were unavailable, so the contracts follow the supplied exercise material.

For EX-0, Lighthouse 13.6 reported 100/100 for accessibility on the production sample feed on December 18, 2026. The score applies to that rendered EX-0 page.

See [PROJECT_RULES.md](PROJECT_RULES.md), [TASK_DECOMPOSITION.md](TASK_DECOMPOSITION.md), [AI_PROMPTS.md](AI_PROMPTS.md) and [AI_FAILURE_AUDIT.md](AI_FAILURE_AUDIT.md).
