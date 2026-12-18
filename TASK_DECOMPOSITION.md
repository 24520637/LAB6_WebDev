# Lab 6 Sprint 1 work breakdown

**UIT - VNUHCM / S3T | Himass and TanVuu Social Evidence Feed | Exercises 0.1 and 0.2**

The local checkout and GitHub repository began empty. Build a greenfield React frontend for incident stories, community evidence, and moderator verification. The paths below are planned relative to that baseline. Deliver an English rules handbook, WBS, standalone AI prompts, runnable frontend, automated checks, architecture README, and verified AI failure audit on `EX-0`.

The supplied exercise images and rules summary define the available requirements. The full deck and exact feed contract were unavailable. Use the schemas in `src/feed.ts` and the integration contract in `README.md` as explicit local assumptions. Use fictional records and stubbed SDK or HTTP responses for local verification. Live Firebase, Pusher, Cloudinary, and a compatible API require service configuration. Backend implementation, storage provisioning, and MCP work belong to later lab scope.

## T01 - Scope and contracts

**Acceptance and commit** - Each requirement maps to an implementation, test, or external dependency. Include the resulting plan in the opening `docs(lab)` commit.

### T01.1 - Inventory the checkout and remote

- **Scope and dependencies** - Shared. None.
- **Files and work** - Record the baseline in `TASK_DECOMPOSITION.md`. Inspect the workspace, Git status, and upstream refs. Identify user changes, existing services, and material that was supplied.
- **Test and expected result** - Use `git status -sb` and `git ls-remote origin` after initialization. The baseline records an empty starter and remote. A later rerun should reflect the current branch state without treating it as the original baseline.

### T01.2 - Define the submission and missing inputs

- **Scope and dependencies** - Shared. T01.1.
- **Files and work** - List deliverables and assumptions in `TASK_DECOMPOSITION.md`. Use `README.md` for payload shapes and operating modes. Identify the exact feed contract, service credentials, and endpoints that would be needed for a live smoke test.
- **Test and expected result** - Walk the requirement checklist at the end of this WBS. Each item points to a task and expected evidence. A reader can distinguish what the sample feed exercises from what requires a live service.

## T02 - Project foundation

**Acceptance and commits** - Rules and prompts precede feature work. The auth commit includes runnable tooling and public configuration. A clean install succeeds and real environment files are ignored.

### T02.1 - Create the planning documents

- **Scope and dependencies** - Shared. T01.2.
- **Files and work** - Write `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_PROMPTS.md`, and `AGENTS.md`. Consolidate the supplied course policies, give every work package a standalone execution prompt, and link the repo guidance to both.
- **Test and expected result** - Open the four files and follow their links. Each prompt states its contract and expected result without requiring the reader to locate a slide. The documents use English and short hyphens in prose.

### T02.2 - Scaffold strict React tooling

- **Scope and dependencies** - Shared. T02.1.
- **Files and work** - Configure `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, and `eslint.config.js`. Use React 19, strict TypeScript, modular Firebase v10 or later, Zod v4, and npm scripts for build and test gates.
- **Test and expected result** - Run `npm ci` and `npm run typecheck` once the entry point exists. The locked install succeeds and TypeScript exits with zero errors. React and React DOM resolve to major version 19.

### T02.3 - Define public configuration and secret boundaries

- **Scope and dependencies** - Shared. T02.2.
- **Files and work** - List public Firebase web identifiers, the API base URL, and public Pusher identifiers in `.env.example`. Add patterns in `.gitignore` for real environment files and test/build outputs. Keep Cloudinary signing credentials and Firebase Admin secrets server-side.
- **Test and expected result** - Run `git check-ignore .env .env.local` and inspect `git ls-files .env.example`. Both real environment paths are ignored and the placeholder template is tracked. Starting Vite with empty configuration displays sample records.

## T03 - Exercise 0.1 authentication

**Acceptance and commit** - `feat(auth)` includes a React 19 entry point and modular Firebase dialog. Runtime validation rejects bad credentials, typing leaves the observer alone, and keyboard users can submit and dismiss the dialog.

### T03.1 - Mount the React application

- **Scope and dependencies** - 0.1. T02.2.
- **Files and work** - Match the mount target in `index.html` and `src/main.tsx`. Render `src/App.tsx` with `createRoot` from `react-dom/client` and `StrictMode`. Import `src/styles.css`.
- **Test and expected result** - Start `npm run dev` and open the printed address. The app mounts, its heading renders, and DevTools shows no React mount errors. `npm run build` produces `dist/`.

### T03.2 - Define credential and profile schemas

- **Scope and dependencies** - 0.1. T02.2.
- **Files and work** - In `src/auth.ts`, validate a trimmed email address, a password of at least six characters, and a trimmed registration display name between two and 80 characters. Add targeted cases to `src/auth.test.ts`.
- **Test and expected result** - Run `npm test`. The auth tests reject a three-character password and an 81-character name. Manually submit a malformed email in the dialog and confirm that the email validation message appears before any credential submission.

### T03.3 - Own the Firebase session subscription

- **Scope and dependencies** - 0.1. T02.3, T03.2.
- **Files and work** - Initialize Firebase in `src/auth.ts` only with complete public settings. Subscribe with modular `onAuthStateChanged` in `src/useSession.ts` and return its unsubscribe callback. Keep the observer independent of form values. Put the targeted SDK-mock test in `src/lifecycle.test.tsx`.
- **Test and expected result** - Run `npm test`. Rerender the hook with a mocked user. The subscription count stays at one per mounted effect and unmount calls unsubscribe once. During a configured manual session, typing into a credentials field creates no auth observer or sign-in request.

### T03.4 - Submit and dismiss the native authentication dialog

- **Scope and dependencies** - 0.1. T03.1, T03.2, T03.3.
- **Files and work** - In `src/AuthDialog.tsx`, use native `dialog`, `showModal()`, linked `useId()` labels, and form `onSubmit`. Implement sign-in and registration, show validation and service feedback, and disable duplicate submissions while pending. Wire sign-out in `src/App.tsx` and focus styles in `src/styles.css`.
- **Test and expected result** - Run `npm run test:e2e` after T06.2. Press Enter with a short password and expect a visible validation alert. Press Escape and expect the dialog to close and focus to return to the trigger. During a live smoke test, valid credentials update the session and Sign out returns it to guest state.

## T04 - Exercise 0.2 feed and realtime

**Acceptance and commit** - `feat(feed)` renders the typed shell, updates by ID, and cleans up the realtime subscription. Browser checks confirm semantic controls, clipboard sharing, and a clean console.

### T04.1 - Define typed feed contracts and sample data

- **Scope and dependencies** - 0.2. T01.2, T02.2.
- **Files and work** - Define `PostProps`, `StoryProps`, runtime schemas, and `sampleFeed` in `src/feed.ts`. Require stable IDs and valid timestamps, carry verification in the post schema, and document the payloads and event names in `README.md`.
- **Test and expected result** - Run `npm run typecheck` and `npm test`. The feed fixtures use valid types, and the lifecycle test sends an invalid event body that never reaches the post callback.

### T04.2 - Compose the feed and accessible controls

- **Scope and dependencies** - 0.2. T03.1, T04.1. Use the real form after T05.1.
- **Files and work** - Implement `StoriesStrip` and `PostStream` in `src/FeedSections.tsx`. Compose them with `EvidenceUploadForm` in `src/App.tsx`. Use `key={post._id}` for posts and stable story IDs. Include named native Like, Verify, and Share buttons with pressed states. Check the moderator claim before enabling Verify, copy a permalink for Share, and lay out the view in `src/styles.css`.
- **Test and expected result** - Run `npm run test:e2e`. The sample contains distinct post IDs, Enter toggles Like, Share copies the correct post hash, guest Verify is disabled, and rendering emits zero browser console warnings or errors.

### T04.3 - Merge new posts, repeat IDs and late snapshots

- **Scope and dependencies** - 0.2. T04.1.
- **Files and work** - In `src/feed.ts`, prepend unseen IDs and replace an existing row in place. In `src/App.tsx` and `src/api.ts`, load the initial snapshot and merge it without overwriting deltas already delivered to the UI. Cancel the snapshot request on teardown. Add regressions in `src/feed.test.ts`.
- **Test and expected result** - Run `npm test`. Insert a post ahead of an existing one, send the same ID with updated verification, then merge a stale snapshot. The ID appears once, the existing row stays in position on update, and its current verification survives.

### T04.4 - Bind Pusher events and release resources

- **Scope and dependencies** - 0.2. T04.1, T04.3.
- **Files and work** - Add `src/usePusherDelta.ts` for post create, post update and story create events. Validate payloads before invoking callbacks. Use stable callbacks in `src/App.tsx`. Unbind all handlers, unsubscribe the channel, and disconnect in the effect cleanup. Test the lifecycle in `src/lifecycle.test.tsx`.
- **Test and expected result** - Run `npm test`. A malformed event is ignored, a valid event invokes the callback once, the handler makes no network fetch, and unmount calls all three cleanup methods. With a configured service, send a new event and look for a prepended post with no extra snapshot request.

## T05 - Exercise 0.2 signed evidence upload

**Acceptance and commit** - Include the upload in `feat(feed)`. The application uses two Bearer-authenticated requests around a provider upload with browser-generated multipart headers. It displays a saved post only after valid finalization.

### T05.1 - Validate the caption and file before signing

- **Scope and dependencies** - 0.2. T03.3, T04.1.
- **Files and work** - In `src/EvidenceUploadForm.tsx`, link the caption and image fields, require a caption of at most 500 characters, and disable publishing for guests or absent API settings. In `src/api.ts`, check that the file contains 1 byte to 5 MiB and is JPEG, PNG, or WebP. Add boundary checks in `src/api.test.ts`.
- **Test and expected result** - Run `npm test`. Reject an empty file, an oversized image, and a GIF before the token getter or signer runs. Accept a supported nonempty WebP in the client validator.

### T05.2 - Sign, upload, then finalize

- **Scope and dependencies** - 0.2. T02.3, T05.1.
- **Files and work** - In `src/api.ts`, document and validate the sign ticket, Cloudinary HTTPS endpoint, provider `public_id`, and returned post. Send the Firebase Bearer token to `POST /uploads/sign` and `POST /posts`. Upload the file with native `FormData` and allow Fetch to supply its multipart header. Document the contract in `README.md`.
- **Test and expected result** - Run `npm test`. The mocked flow calls signer, provider, and finalizer in order. The provider request includes the original image and matching public ID, has a generated multipart boundary, and omits Authorization. Both application mutations carry the Bearer token and the final result is the validated persisted post.

### T05.3 - Keep errors and cancellation observable

- **Scope and dependencies** - 0.2. T05.2.
- **Files and work** - In `src/api.ts` and `src/EvidenceUploadForm.tsx`, handle 401, 403, 500, timeout, malformed results, and user cancellation. Prevent concurrent submissions. Show a useful status and merge the post into `src/App.tsx` only after success.
- **Test and expected result** - Run `npm test` for automated 401, 500, timeout and caller abort scenarios. With a stubbed configured service, return a 403 or a malformed post body and check that no new post is rendered. Cancel an in-flight upload and expect a stopped status without a success message.

## T06 - Verification and submission evidence

**Acceptance and commits** - The checks, CI workflow, and architecture README land with `feat(feed)`. The final `docs(audit)` commit contains only the audit and cites the finished feature hashes.

### T06.1 - Run the build and unit gates

- **Scope and dependencies** - Shared. T03.2, T03.3, T04.3, T04.4, T05.3.
- **Files and work** - Review `src/auth.test.ts`, `src/api.test.ts`, `src/feed.test.ts`, and `src/lifecycle.test.tsx`. Run the type, lint, unit and build scripts defined in `package.json`.
- **Test and expected result** - Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. The reference run has zero TypeScript or ESLint errors, 13 passing Vitest cases, and a generated production bundle.

### T06.2 - Exercise desktop, keyboard and mobile behavior

- **Scope and dependencies** - Shared. T03.4, T04.2, T05.3.
- **Files and work** - Use `playwright.config.ts` and `tests/exercises.spec.ts` with fixture configuration. Capture the visible auth error, interaction feedback, 375 px sample feed, and test report as screenshot evidence.
- **Test and expected result** - Run `npx playwright install chromium` and `npm run test:e2e`. Expect three passing browser cases, no page overflow at 375 px, and no reported axe violations in the scanned sample and dialog. Screenshots show the visible outcomes. Lifecycle and network properties require the automated checks.

### T06.3 - Document architecture and measure the production sample

- **Scope and dependencies** - Shared. T04.4, T05.3, T06.1, T06.2.
- **Files and work** - In `README.md`, document startup, fixture mode, API and event contracts, external setup, and the limits of verification. In `.github/workflows/ci.yml`, run typecheck, lint, Vitest, build, and Playwright on pushes and pull requests.
- **Test and expected result** - Serve the output from `npm run build` and run Lighthouse Accessibility on the sample feed. The target is at least 95; the recorded local sample score is 100. On GitHub, the workflow should complete all gates for the published revision.

### T06.4 - Document actual AI draft failures

- **Scope and dependencies** - Shared. T06.1, T06.2, T07.1.
- **Files and work** - In `AI_FAILURE_AUDIT.md`, record each reproduced defect with the date, context, prompt, faulty code or API use, detection, architectural cause, correction, passing retest, and exact correction commit reference.
- **Test and expected result** - Review each entry against the reproduced failure and passing test. Resolve every referenced hash with `git show`. The audit contains at least three reproduced defects and its final commit contains only the audit file.

## T07 - Atomic commits and publish

**Acceptance** - GitHub lists the planning commit, `feat(auth)`, `feat(feed)`, and the audit-only commit in that order from oldest to newest. The checkout is clean, the remote ref matches local HEAD, and the CI result is recorded with its run link.

### T07.1 - Review feature boundaries and commit hashes

- **Scope and dependencies** - Shared. T02.1, T06.1, T06.2, T06.3.
- **Files and work** - Review the staged docs, code, and tests before committing. Commit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_PROMPTS.md`, and `AGENTS.md` first. Keep the auth scaffold and feed integration in separate `feat` commits. Save both feature hashes for T06.4.
- **Test and expected result** - Use `git log`, `git show`, and `git ls-files`. Verify the three commit boundaries and confirm no real environment files or credentials are tracked.

### T07.2 - Publish and verify EX-0

- **Scope and dependencies** - Shared. T07.1, T06.4.
- **Files and work** - Commit only `AI_FAILURE_AUDIT.md` after the feature commits. Push `EX-0` to `24520637/LAB6_WebDev` and check the latest workflow result.
- **Test and expected result** - Compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/EX-0`. The SHA matches exactly and `git status -sb` shows a clean branch. Report pass, failure, or pending CI as observed.

## Critical path and classroom order

The critical path starts with T01 and T02, then follows auth session ownership, file validation, upload, and error handling through T03.3 and T05.1 to T05.3. The feed path through T04.1, T04.3 and T04.4 can proceed alongside auth once tooling is ready. Both converge at browser verification and publication. The audit can collect failure evidence during implementation and must wait for the feature hashes before its final commit.

- **Minutes 0 to 10** - Confirm scope, document assumptions, and scaffold the repo.
- **Next 10 to 20 minutes** - Implement the auth dialog and define feed contracts. Schema and fixture work can run independently of the session observer.
- **Next 15 to 30 minutes** - Compose the feed and implement delta merging, cleanup, and signed upload. Run targeted tests while integrating the UI.
- **Final 5 to 15 minutes** - Run the gates, save screenshots and audit evidence, review the commits, and push. GitHub Actions can finish after the classroom window.

## Requirements-to-task checklist

- React 19 and strict TypeScript - T02.2, T03.1, T06.1.
- Modular Firebase, stable observer, Zod credentials, and native accessible forms - T03.2, T03.3, T03.4.
- Typed Stories, evidence composer, post stream, stable keys, and semantic controls - T04.1, T04.2, T05.1.
- Snapshot reconciliation, validated Pusher deltas, and cleanup - T04.3, T04.4.
- Native multipart, MIME and size checks, Bearer signing and finalization, and error paths - T05.1, T05.2, T05.3.
- Unit tests, accessibility, clean browser console, screenshots, architecture, and CI - T06.1, T06.2, T06.3.
- Rules, prompts, secret isolation, audit, atomic commits, and published branch - T02.1, T02.3, T06.4, T07.1, T07.2.

# EX-1 - Sprint 2 work breakdown

The 75 to 120 minute sprint extends EX-0. Use private Cloudflare R2 staging and a separate CDN-backed publication bucket. The provided Exercise 1.1, Exercise 1.2 and Sprint 2 images define the available requirements. The complete reference slides 24 and 25 are unavailable.

### T11.1 - Define the v2 upload exchange

- **Dependencies and files** - EX-0 baseline. `shared/media.ts`, `src/api.ts`, `src/api.test.ts`.
- **Work** - Validate image metadata and the signed PUT ticket. Use Bearer JSON to sign and finalize, raw bytes for the R2 PUT, and the returned typed post to update the feed.
- **Check** - Run `npm test`. A mock records sign, upload and finalize in order. Expect the provider to receive only the file and signed headers, a failed PUT to skip finalization, and the API to receive only authenticated JSON.

### T11.2 - Show and cancel actual transfer progress

- **Dependencies and files** - T11.1. `src/ImageUpload.tsx`, `src/EvidenceUploadForm.tsx`, `src/styles.css`, `tests/exercises.spec.ts`.
- **Work** - Use native XHR upload events and an accessible progress bar. Preserve EX-0 cancellation, validation and post-delta behavior.
- **Check** - Run unit and Playwright tests. Expect a real running percentage during transfer, a typed post after finalization, and no success after failure or cancellation.

### T12.1 - Implement the secure signing and object publication boundary

- **Dependencies and files** - T11.1. `server/storage.ts`, `server/tickets.ts`, `server/errors.ts`, `server/storage.test.ts`.
- **Work** - Sign an immutable staging PUT for 120 seconds with exact MIME and byte count. Bind a short-lived finalization ticket to the Firebase UID. Check stored metadata and image signatures with a ranged read, then copy the matching object to the CDN bucket.
- **Check** - Run `npm test`. Inspect the presigned URL lifetime and signed headers. Expect tampered, expired or foreign tickets and metadata or content mismatches to fail before publication.

### T12.2 - Implement Firebase-protected Express and MongoDB routes

- **Dependencies and files** - T11.1, T12.1. `server/app.ts`, `server/index.ts`, `server/posts.ts`, `server/app.test.ts`, `.env.example`.
- **Work** - Add the v2 routes, Firebase Admin verification, strict Mongoose persistence, chronological reads, and centralized async error mapping. Trust only provider-verified media and authenticated identity.
- **Check** - Run `npm test`. Expect invalid auth to return 401, invalid signing metadata to return 400, an unauthorized moderator update to return 403, and valid finalization to return a typed post. Retry the same ticket and expect one saved record.

### T12.3 - Bound the avatar multipart exception

- **Dependencies and files** - T12.2. `server/app.ts`, `server/storage.ts`, `server/app.test.ts`, `package.json`, `package-lock.json`.
- **Work** - Use patched Multer 2.5 with memory limits for a single small avatar behind auth. Check magic bytes before storing. Keep the main evidence upload on the signed PUT path.
- **Check** - Run `npm test`. Expect a supported image to reach storage, an oversized avatar to return 413, and a mismatched signature to return 415.

### T13.1 - Verify builds and collect evidence

- **Dependencies and files** - T11.2, T12.3. `README.md`, `package.json`, `tsconfig.json`, `vite.config.ts`, `.github/workflows/ci.yml`, browser and server tests.
- **Work** - Document browser and server environment, private staging lifecycle, CDN CORS setup and live verification limits. Run type, lint, build, unit and browser gates. Capture the visible upload flow and test report.
- **Check** - Require green gates and scan built assets with sentinel server secret values present during the build. Expect no sentinel in browser assets. Distinguish mocked integrations from a live deployment.

### T13.2 - Audit and publish EX-1

- **Dependencies and files** - T13.1. `AI_FAILURE_AUDIT.md`, local and remote EX-1 refs.
- **Work** - Put planning before `feat(media)` and `feat(api)`. Record reproduced defects and exact correction hashes in the audit-only final commit. Push EX-1 and compare local and remote revisions.
- **Check** - Expect distinct feature commits, accurate audit references and matching branch heads. Report the actual CI result.

# EX-2 - Exercises 2.1 and 2.2 work breakdown

EX-2 branches from the completed Sprint 2 history on EX-1. Plan first, then commit the MCP server, then the QA agent, and add the reproduced audit entries last.

### T21.1 - Register typed component inspection

- **Files and dependencies** - Existing React source. `agent/components.ts`, `agent/mcp.ts`, `agent/mcp.test.ts`.
- **Work** - Register component listing and reading with the split server package and Zod v4 input and output schemas. Bound file reads and return typed content or a recoverable tool error.
- **Check** - List tools and read an allowlisted component. Expect structured source and its digest. Unknown, missing and invalid entries must fail without closing the server.

### T21.2 - Implement stdio and local Streamable HTTP

- **Files and dependencies** - T21.1. `agent/mcp.ts`, `agent/mcp-main.ts`, `agent/mcp.test.ts`, npm scripts.
- **Work** - Use the modern SDK factories. Bind HTTP to loopback, validate Host and Origin, and keep application diagnostics on stderr.
- **Check** - Use subprocess and HTTP client tests. Parse stdout as JSON-RPC, expect 403 for mismatched Origin, and verify modern protocol tool calls recover after expected errors.

### T22.1 - Collect local browser and runtime evidence

- **Files and dependencies** - T21.2. `agent/browser-qa.ts`, the CLI, Playwright configuration.
- **Work** - Launch isolated Playwright and Chrome DevTools MCP children. Take the accessibility snapshot at desktop and narrow widths and collect console, network, and trace details. Expose only fixed local QA operations to the model.
- **Check** - Against local Vite sample mode, expect the Evidence feed and action controls in the accessibility snapshot. Report trace and request observations separately. Leave INP unmeasured when no qualifying evidence is reported.

### T22.2 - Bound Gemini and require approval for repairs

- **Files and dependencies** - T21.1, T22.1. `agent/qa-agent.ts`, `agent/repair.ts`, the CLI and tests.
- **Work** - Use ToolLoopAgent with a 20-step stop condition, scoped read tools, and a single reviewed replacement tool. Display a concrete diff before a human can approve it. Reject stale input and ambiguous changes. Offer a native Gemini read-only HTTP inspection mode.
- **Check** - Drive the agent with a fixture model. Expect repeat tool calls to stop by step 20, denial to leave files unchanged, and approval to affect only the reviewed source.

### T23.1 - Verify, audit and publish EX-2

- **Files and dependencies** - T21.2, T22.2. `README.md`, `AI_FAILURE_AUDIT.md`, npm scripts and branch refs.
- **Work** - Document the two protocol transports, local QA, approval and credential requirements. Record real draft failures and their correction commits. Push EX-2 after local gates and capture CLI or test evidence.
- **Check** - Expect a clean branch matching GitHub and distinct planning, MCP, QA and audit commits. Report observed CI and whether a credentialed model call was possible.

# EX-3 - Verification gates, defensive QA and career evidence

Branch from the completed EX-2 history. Sprint 3 allows 120 to 155 minutes and reuses the established MCP server and browser QA. The supplied images define the available contract. The full reference slides 26 and 27 were unavailable.

### T31.1 - Define repository and scoped instructions

- **Dependencies and files** - EX-2 baseline. Update `AGENTS.md`; add `src/AGENTS.md`, `server/AGENTS.md`, and `agent/AGENTS.md`.
- **Work** - Document Node setup, local commands, scoped inheritance, TypeScript conventions, sensitive handling and PR requirements.
- **Check** - Read the root plus each scoped file and walk a frontend, API or MCP change through them. Expect runnable commands and clear, nonconflicting instructions for each path.

### T31.2 - Implement read-only environment auditing

- **Dependencies and files** - T31.1. Add `agent/audit-files.ts`, `agent/env-audit.ts` and fixture coverage in `agent/audit.test.ts`.
- **Work** - Inspect bounded local source and Git environment-file state. Report credential indicators, tracked private environment files and unignored private environment paths without reading private environment contents.
- **Check** - Run the fixture suite on a temporary Git directory with a synthetic credential, tracked and untracked env files, and ignored env controls. Expect rule IDs and relative locations, with no secret excerpts.

### T31.3 - Implement the JSX button audit

- **Dependencies and files** - T31.1. Add `agent/button-audit.ts`; extend `agent/audit.test.ts`.
- **Work** - Inspect JSX via the TypeScript parser. Detect non-native buttons, missing accessible names and invalid pressed semantics. Accept named native actions and genuine links.
- **Check** - Run intentional defect and compliant component fixtures. Expect actionable findings and a clean result for the compliant fixture. Treat rendered accessibility checks as separate evidence.

### T31.4 - Expose structured MCP results and wire verification

- **Dependencies and files** - T31.2, T31.3. Add `agent/audit-tools.ts`, `agent/audit-main.ts`; update `agent/mcp.ts`, `agent/mcp.test.ts`, `agent/qa-agent.ts`, `agent/qa-main.ts`, `package.json` and `.github/workflows/ci.yml`.
- **Work** - Register the two named tools with strict schemas. Return structured findings with isError on a defect. Integrate read-only results into the QA agent and run both from a local CLI and CI. Preserve the type, lint, unit, build and browser gates.
- **Check** - Use a modern MCP client against a temporary fixture. Expect findings, protocol recovery and a clean baseline on the real repository. Run the full verification workflow and collect Playwright MCP evidence.

### T32.1 - Write the 2026 skills brief

- **Dependencies and files** - EX-2 baseline. Add `docs/CAREER_SKILLS_2026.md`.
- **Work** - Compare routine boilerplate to six evidence-backed differentiators. Verify primary survey claims and translate each skill into a concrete portfolio artifact.
- **Check** - Verify each number, date, audience and link against its source. Expect all six skills and no unsupported numerical claim.

### T32.2 - Prepare the live defense

- **Dependencies and files** - T31.4, T32.1. Add `docs/LIVE_DEFENSE.md` and update `README.md`.
- **Work** - Prepare three 60-second defense rounds with architecture, bounded debugging and commit-review evidence. Distinguish an intentional fixture from an actual AI failure.
- **Check** - Rehearse the specified actions against the repo. Expect evidence for an end-to-end upload boundary, one deterministic bug regression and a focused commit review.

### T33.1 - Audit, verify and publish

- **Dependencies and files** - T31.4, T32.2. Update `AI_FAILURE_AUDIT.md` last and verify local and remote EX-3 refs.
- **Work** - Sequence planning, governance and QA, career and defense documentation, then verified audit entries. Cite correction commits for observed failures and capture final CI evidence.
- **Check** - Verify the audit-only last commit, matching branch heads and actual CI status.
