# AI prompt record

## Master prompt - Generate the WBS

> Write a work breakdown structure in `TASK_DECOMPOSITION.md` for Sprint 1 of the UIT - VNUHCM / S3T Lab 6 Himass and TanVuu Social Evidence Feed. The 40 to 75 minute classroom sprint covers Exercises 0.1 and 0.2. The local checkout and remote began empty, so plan a greenfield React frontend. Produce the plan only. Leave implementation to the follow-up prompts. Write in English with ASCII hyphens for prose punctuation.
>
> Start by checking the repository tree and Git history, then state the verified baseline and list the expected deliverables. Use the functional requirements below as the task inputs. Where a backend, cloud project, or exact external contract is unavailable, name the missing input, propose a local assumption explicitly, and state how to test without credentials. Never mark a live dependency verified from a mock or fixture.
>
> Use these work packages and split each into numbered subtasks, such as T03.1. Keep each leaf focused enough to implement and verify independently:
>
> 1. **T01 - Scope and contracts.** Inventory local files and remote refs. State the exercise boundaries and map each requirement to its implementation and test. Distinguish sample records, configured service behavior, and deferred full-lab work.
> 2. **T02 - Project foundation.** Specify the touched Vite, npm, TypeScript, lint, and environment files. Require React 19, strict TypeScript, Zod v4 and Firebase modular SDK v10 or later. Identify which Vite values are public, ignore real environment files, and include the repo rules, agent guidance, and prompt record.
> 3. **T03 - Exercise 0.1.** Separate bootstrap, schemas, session ownership, and dialog work. Define credential and registration inputs and validation messages. Plan createRoot, a single auth listener per mounted effect, unsubscribe on teardown, and sign-in, registration and sign-out outcomes. Specify native dialog and form behavior, linked useId labels, Enter submission, Escape dismissal, focus restoration, and blocked double submission. Include checks for an invalid email, password under six characters, display name over 80 characters, field edits and listener cleanup.
> 4. **T04 - Exercise 0.2 feed.** Define PostProps and StoryProps, their runtime validators, and initial snapshot semantics. Plan the StoriesStrip, EvidenceUploadForm and PostStream composition and stable post._id keys. Include native Like, Verify and Share buttons with accessible names and pressed states. For usePusherDelta, plan to prepend new IDs, replace existing entries in place, reject invalid events, preserve live updates when a late snapshot arrives, and perform no collection refetch on event receipt. Specify cleanup order: unbind handlers, unsubscribe the channel, then disconnect. Include one regression scenario per invariant.
> 5. **T05 - Signed evidence upload.** Specify the file, caption, signing ticket and persisted post contracts. Reject empty files, files over 5 MiB, and MIME types outside JPEG, PNG and WebP before requesting signing. Obtain the Firebase ID token for the application mutations, send bytes directly to the signed provider URL using browser FormData, and let Fetch generate the multipart boundary. Publish to the feed after authenticated finalization returns a valid post. Describe the expected result for 401, 403, 500, timeout, cancellation and malformed responses. Verify that the provider receives no Firebase Bearer token.
> 6. **T06 - Verification and evidence.** Plan separate strict type, lint, unit, production build and Playwright gates. Include desktop and narrow layout checks, keyboard exercises, the expected clean browser console, mock-driven upload and realtime tests, and an accessibility score target of at least 95 for the sample page. Specify what screenshots will prove and what requires tests. Plan an architecture README and an audit entry for each actual AI-generated defect, with the original prompt, faulty excerpt, detection, root cause, correction, retest, date, and exact correction commit.
> 7. **T07 - Git handoff.** Plan the first commit for PROJECT_RULES.md, TASK_DECOMPOSITION.md, AI_PROMPTS.md and AGENTS.md, then separate feat(auth) and feat(feed) commits. Plan the audit-only commit after the two feature hashes exist. Verify a clean checkout, no tracked credentials, matching local and remote EX-0 heads, and document the latest CI result.
>
> For each leaf, include its ID, exercise or shared scope, prerequisite IDs, exact files or directories, implementation steps, expected artifact, failure cases, and a verification command or browser procedure with its expected observable result. Mark file paths as planned when the repo is empty. Give each parent its acceptance condition and intended commit. End with the critical path, tasks that can run independently, the order in which to spend the classroom sprint, and a requirements-to-task checklist. Avoid generic entries such as "test auth" unless you specify the input, action, expected outcome, and evidence to save.

## Subtask execution prompts

### T01.1 - Inventory the checkout and remote

> **Prerequisites** - None.
>
> **Files** - `TASK_DECOMPOSITION.md`.
>
> **Implementation** - Inspect the working tree, existing commits and remote refs. Record whether the initial Lab 6 checkout and remote contained any starter implementation. Note local changes, available course material and configured services. Preserve existing user work and use only observed facts for the baseline.
>
> **Verification and expected result** - Run `git status -sb` and `git ls-remote origin` after Git initialization. Record the commands and their outcome. Expected result: the original empty baseline is distinguished from a later run against an existing branch.

### T01.2 - Define delivery scope and missing inputs

> **Prerequisites** - T01.1.
>
> **Files** - `TASK_DECOMPOSITION.md` and `README.md`.
>
> **Implementation** - Map the auth, feed, upload, quality gates and audit deliverables to named work items. Record the unavailable full deck and exact feed contract. Define the assumed client-facing payloads and explain what works with fictional data, what uses stubs and what requires Firebase, Pusher, Cloudinary and a compatible API.
>
> **Verification and expected result** - Trace every requirement in the WBS checklist to a subtask and evidence item. Expected result: each capability has an owner and verification route, and live integration limits are explicit.

### T02.1 - Write project rules and planning documents

> **Prerequisites** - T01.2.
>
> **Files** - `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_PROMPTS.md` and `AGENTS.md`.
>
> **Implementation** - Consolidate the supplied Lab 6 Git, AI audit, frontend, backend, storage, MCP, CI and grading rules. Define numbered WBS leaves and write one self-contained prompt for each leaf. Link repository instructions to the rules, WBS and prompts. Use English and short hyphens in prose.
>
> **Verification and expected result** - Compare the subtask headings in the WBS and prompt record, and follow the file links in `AGENTS.md`. Expected result: all 22 leaf IDs appear once in the same order and the prompts state their requirements directly.

### T02.2 - Set up strict React tooling

> **Prerequisites** - T02.1.
>
> **Files** - `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts` and `eslint.config.js`.
>
> **Implementation** - Set up a Vite browser project with React and React DOM 19, strict TypeScript, Zod v4 and the modular Firebase SDK v10 or later. Lock dependency versions in the npm lockfile. Define development, build, lint, type checking, Vitest and Playwright scripts.
>
> **Verification and expected result** - Run `npm ci`, inspect `npm ls react react-dom`, and run `npm run typecheck` after T03.1 provides the entry point. Expected result: the locked install succeeds, both React packages resolve to major version 19, and the type check exits with zero errors.

### T02.3 - Define environment settings and ignore secrets

> **Prerequisites** - T02.2.
>
> **Files** - `.env.example` and `.gitignore`.
>
> **Implementation** - List only public Firebase web identifiers, Pusher identifiers and the API base URL in the sample environment file. Exclude real environment files and generated dependency, build and test outputs. Keep provider signing keys and Firebase Admin secrets outside the client configuration.
>
> **Verification and expected result** - Run `git check-ignore .env .env.local` and `git ls-files .env.example`. Start Vite without service settings after T04.2. Expected result: the two real environment paths are ignored, the template is tracked, and the app renders sample records.

### T03.1 - Mount the React app

> **Prerequisites** - T02.2.
>
> **Files** - `index.html`, `src/main.tsx`, `src/App.tsx` and `src/styles.css`.
>
> **Implementation** - Make the HTML mount ID match the React entry point. Use `createRoot` from `react-dom/client`, wrap the application in `StrictMode`, and import its stylesheet. Give the initial shell a meaningful page title and handle its favicon so mounting does not yield a resource error.
>
> **Verification and expected result** - Run `npm run dev`, open the printed local address and inspect the browser console. Run `npm run build`. Expected result: the application heading renders, the browser records no mount error, and the build produces `dist/`.

### T03.2 - Validate credentials and registration fields

> **Prerequisites** - T02.2.
>
> **Files** - `src/auth.ts` and `src/auth.test.ts`.
>
> **Implementation** - Create Zod v4 schemas for a trimmed valid email and a password of at least six characters. Extend the registration schema with a trimmed display name of two to 80 characters. Return field-specific errors before any Firebase request. Add cases for a three-character password and an 81-character name.
>
> **Verification and expected result** - Run `npm test`. After T03.4, submit `bad-email` with otherwise valid credentials and observe the result. Expected result: Vitest rejects both invalid boundary cases, the dialog reports the malformed email, and the SDK submit method is not called for the malformed input.

### T03.3 - Manage the Firebase session lifecycle

> **Prerequisites** - T02.3 and T03.2.
>
> **Files** - `src/auth.ts`, `src/useSession.ts` and `src/lifecycle.test.tsx`.
>
> **Implementation** - Initialize Firebase only when required web settings are available. Use modular `onAuthStateChanged` once per mounted effect, independent of credential input state. Return its unsubscribe function and expose the observed user as typed session state. Mock the modular SDK in the lifecycle test.
>
> **Verification and expected result** - Run `npm test` and rerender the mocked hook before unmounting it. With configured Firebase, type into a credential field without submitting. Expected result: an ordinary rerender leaves the observer count at one per mounted effect, unmount calls unsubscribe, and typing sends no credential request.

### T03.4 - Build the native auth dialog

> **Prerequisites** - T03.1, T03.2 and T03.3.
>
> **Files** - `src/AuthDialog.tsx`, `src/App.tsx` and `src/styles.css`.
>
> **Implementation** - Use native `dialog` and `showModal()` with `useId()` label associations and a form `onSubmit`. Wire sign-in and registration to the validated schema inputs and display errors without exposing credentials. Prevent duplicate submission while a request is pending. Add sign-out and visible focus styling.
>
> **Verification and expected result** - After T06.2, run `npm run test:e2e`. Enter a short password and press Enter, then press Escape. Expected result: a validation alert appears, the dialog closes on Escape, and focus returns to its trigger. In a configured smoke test, valid sign-in and sign-out update session state.

### T04.1 - Define feed schemas and sample records

> **Prerequisites** - T01.2 and T02.2.
>
> **Files** - `src/feed.ts` and `README.md`.
>
> **Implementation** - Define strict `PostProps` and `StoryProps` with Zod runtime validators. Require stable IDs and valid timestamps. Include the verification flag in posts and provide fictional records for a sample-mode snapshot. Record the snapshot shape and realtime event names in the README.
>
> **Verification and expected result** - Run `npm run typecheck`. After T04.4, run `npm test` and send a malformed event in the SDK-mock test. Expected result: the sample records satisfy the declared types and the malformed event never reaches the post callback.

### T04.2 - Compose the feed and its interactive controls

> **Prerequisites** - T03.1 and T04.1. Integrate the real upload form after T05.1.
>
> **Files** - `src/FeedSections.tsx`, `src/App.tsx` and `src/styles.css`.
>
> **Implementation** - Render `StoriesStrip` and `PostStream` with an `EvidenceUploadForm` slot. Use `key={post._id}` and stable story keys. Use actual Like, Verify and Share buttons with dynamic accessible names and pressed states. Keep the visible action text in each accessible name. Gate Verify by moderator claim, copy a post permalink on Share, and style visible keyboard focus.
>
> **Verification and expected result** - Run `npm run test:e2e` after T06.2. Press Enter on Like, use Share, and inspect Verify as a guest. Expected result: Like toggles, Share copies the correct anchor, guest Verify stays disabled, and no duplicate-key or other browser warning appears.

### T04.3 - Merge post deltas and late snapshots

> **Prerequisites** - T04.1.
>
> **Files** - `src/feed.ts`, `src/App.tsx`, `src/api.ts` and `src/feed.test.ts`.
>
> **Implementation** - Implement an immutable merge that prepends unseen IDs and replaces a matching row in place. Load the initial snapshot separately from the event flow. Preserve already-delivered deltas when a stale snapshot resolves and cancel the snapshot request on unmount.
>
> **Verification and expected result** - Run `npm test`. Prepend a new ID, deliver the same ID with changed verification, then resolve an older snapshot showing it unverified. Expected result: IDs stay unique, updates preserve row position, and the newer live verification survives.

### T04.4 - Bind and clean up Pusher events

> **Prerequisites** - T04.1 and T04.3.
>
> **Files** - `src/usePusherDelta.ts`, `src/App.tsx` and `src/lifecycle.test.tsx`.
>
> **Implementation** - Listen for post creation, post updates and story creation. Validate event payloads before invoking stable callbacks and apply the delta without refetching the collection. In cleanup, unbind all handlers, unsubscribe the named channel, then disconnect the client. Cover the lifecycle with a mocked Pusher SDK.
>
> **Verification and expected result** - Run `npm test`. Send malformed and valid events, inspect the fetch spy, and unmount the subscriber. Expected result: only valid data reaches the callback, the event handler makes no fetch, and all three cleanup calls occur. If services are configured, publish a new event and observe the row without a new snapshot request.

### T05.1 - Validate local evidence before signing

> **Prerequisites** - T03.3 and T04.1.
>
> **Files** - `src/EvidenceUploadForm.tsx`, `src/api.ts` and `src/api.test.ts`.
>
> **Implementation** - Use linked labels for the evidence file and caption. Require a nonempty caption of no more than 500 characters, and keep publishing disabled for guests or an absent API. Validate file size from 1 byte to 5 MiB and accept JPEG, PNG or WebP before requesting a token or signed ticket.
>
> **Verification and expected result** - Run `npm test`. Submit empty, oversized and GIF fixtures and then validate a supported nonempty WebP. Expected result: invalid files never reach the token getter or signer, and the valid WebP passes the client validator.

### T05.2 - Sign, upload and finalize evidence

> **Prerequisites** - T02.3 and T05.1.
>
> **Files** - `src/api.ts`, `src/api.test.ts` and `README.md`.
>
> **Implementation** - Acquire a Firebase ID token for Bearer-authenticated signing and post finalization. Validate the sign ticket and expected Cloudinary HTTPS destination. Use browser `FormData` for the signed provider upload and let Fetch set the multipart boundary. Match the returned `public_id` to the ticket and validate the final post before returning it. Document the three-request contract.
>
> **Verification and expected result** - Run `npm test` with the mocked signing, provider and finalization flow. Inspect the provider Request and both mutation requests. Expected result: the correct image and public ID reach the provider with a generated multipart boundary and no Firebase authorization header. Both API mutations include the Bearer token and finalization returns a valid persisted post.

### T05.3 - Handle upload failures and cancellation

> **Prerequisites** - T05.2.
>
> **Files** - `src/api.ts`, `src/EvidenceUploadForm.tsx`, `src/App.tsx` and `src/api.test.ts`.
>
> **Implementation** - Handle 401, 403, service failures, timeout, cancellation and malformed payloads. Prevent concurrent submissions. Expose usable feedback and invoke the feed merge only after successful validation of the finalized post.
>
> **Verification and expected result** - Run `npm test` for the 401, 500, timeout and abort cases. In a configured browser using stubbed responses, return 403 or a malformed post and cancel a second upload while in flight. Expected result: no failed or canceled attempt creates a feed row or shows a publication success message.

### T06.1 - Run build, lint and unit verification

> **Prerequisites** - T03.2, T03.3, T04.3, T04.4 and T05.3.
>
> **Files** - `package.json`, `src/auth.test.ts`, `src/api.test.ts`, `src/feed.test.ts` and `src/lifecycle.test.tsx`.
>
> **Implementation** - Review auth, Pusher teardown, merge, file validation, request error and multipart coverage. Execute the declared typecheck, lint, unit and production build scripts. Record failing commands and their exact outcomes if any check fails.
>
> **Verification and expected result** - Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Expected result for the completed submission: zero type or lint errors, the 13 required unit cases passing, and a production bundle in `dist/`.

### T06.2 - Verify browser behavior and capture evidence

> **Prerequisites** - T03.4, T04.2 and T05.3. Their browser checks run when this harness exists.
>
> **Files** - `playwright.config.ts`, `tests/exercises.spec.ts` and generated screenshot or report output.
>
> **Implementation** - Use deterministic fixture settings for Playwright. Cover auth validation by Enter, Escape and restored focus, Like and clipboard sharing, guest Verify, and clean browser output. Run axe desktop and narrow checks and measure overflow at 375 px. Capture the short-password message, active feed controls, mobile layout and report as evidence.
>
> **Verification and expected result** - Run `npx playwright install chromium` and `npm run test:e2e`. Expected result: all three browser cases pass, the monitored console stays clean, the narrow viewport has no page overflow, and axe reports no violations in its tested views.

### T06.3 - Document architecture, Lighthouse and CI

> **Prerequisites** - T04.4, T05.3, T06.1 and T06.2.
>
> **Files** - `README.md` and `.github/workflows/ci.yml`.
>
> **Implementation** - Document startup, local sample mode, API mutation and Pusher contracts, and how to connect live services. Record actual verification limits. Configure CI to install locked dependencies, typecheck, lint, run Vitest, build, install Chromium and run Playwright on pushes and pull requests.
>
> **Verification and expected result** - Serve the production output and run Lighthouse Accessibility on the sample page. Check the GitHub Actions run once published. Expected result: sample accessibility meets the 95 target and the workflow reports each required gate. Report the observed score and CI state rather than predicting a pass.

### T06.4 - Record reproduced AI draft defects

> **Prerequisites** - T06.1, T06.2 and T07.1.
>
> **Files** - `AI_FAILURE_AUDIT.md`, with references to `AI_PROMPTS.md` and the supporting tests.
>
> **Implementation** - Record the date, task prompt, exact faulty excerpt, detection steps, root cause, correction, passing retest and correction commit hash for every reproduced defect. Identify a restated prompt as such. Include at least three genuine entries and keep the audit in a separate commit after the exercise commits.
>
> **Verification and expected result** - Compare each entry with the regression that failed and passed. Resolve both feature hashes with `git show` and inspect the final commit's file list. Expected result: every cited hash contains the correction and the final commit contains only `AI_FAILURE_AUDIT.md`.

### T07.1 - Separate and verify the planning and feature commits

> **Prerequisites** - T02.1, T06.1, T06.2 and T06.3.
>
> **Files** - `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, `AI_PROMPTS.md`, `AGENTS.md`, and the associated source, README, workflow and test files.
>
> **Implementation** - Place the four planning files in the first `docs(lab)` commit, then put Exercise 0.1 in `feat(auth)` and Exercise 0.2 in `feat(feed)`. Include the appropriate scaffold and verification files in the feature commits. Record the two final hashes for T06.4 and inspect the index for local environment files or secrets.
>
> **Verification and expected result** - Use `git log`, `git show`, and `git ls-files`. Expected result: planning precedes both greenfield feature commits, each feature commit has the matching scope, and no actual environment file or private credential is tracked.

### T07.2 - Push and verify the EX-0 submission

> **Prerequisites** - T07.1 and T06.4.
>
> **Files** - `AI_FAILURE_AUDIT.md`, the local `EX-0` branch, the upstream ref and the GitHub Actions run.
>
> **Implementation** - Commit the audit by itself after the two feature commits. Push `EX-0` to `24520637/LAB6_WebDev`, then check the remote ref and latest workflow. Report live integration limits separately from the CI result.
>
> **Verification and expected result** - Run `git rev-parse HEAD`, `git ls-remote origin refs/heads/EX-0`, and `git status -sb`. Expected result: the commit IDs match, the checkout is clean, and the reported CI status matches the selected GitHub run.

## EX-1 subtask execution prompts

### T11.1 - Direct upload client contract

> **Prerequisites and files** - EX-0 baseline. Edit `shared/media.ts`, `src/api.ts` and `src/api.test.ts`.
>
> **Implementation** - Share a strict Zod schema for JPEG, PNG or WebP from 1 byte to 5 MiB. Send only file metadata to authenticated `POST /api/v2/media/sign`. Validate the HTTPS PUT URL, exact signed content type, create-only header, finalization ticket and CDN URL. PUT the original File directly with native XHR and accept a successful empty response. Then send only caption, ticket and CDN URL to authenticated `POST /api/v2/posts`. Parse the returned post.
>
> **Verification** - Mock the two API requests and provider transport. Verify the exact order, bytes and header scopes. Expect failed or canceled PUT to prevent finalization, and invalid metadata to prevent a signing request.

### T11.2 - Progress and cancellation UI

> **Prerequisites and files** - T11.1. Edit `src/ImageUpload.tsx`, `src/EvidenceUploadForm.tsx`, `src/styles.css` and `tests/exercises.spec.ts`.
>
> **Implementation** - Render the existing accessible file control and progress UI in ImageUpload. Reflect measured upload progress, use indeterminate states for signing and finalization, and apply reduced-motion preferences. Retain cancellation and a single active upload.
>
> **Verification** - Intercept the storage request in a browser test. Observe progress before publication, a saved post on success, and no success UI on abort. Use fixture credentials and label mocked evidence accurately.

### T12.1 - Storage and ownership verification

> **Prerequisites and files** - T11.1. Edit `server/storage.ts`, `server/tickets.ts`, `server/errors.ts` and `server/storage.test.ts`.
>
> **Implementation** - Sign R2 PutObject with explicit MIME, byte count, create-only semantics and 120-second expiration. Sign a server-only HMAC finalization ticket with UID, random ID, declared metadata and expiry. On finalization read verified object metadata and a bounded image prefix from private staging. Copy the same object to a distinct CDN bucket with source preconditions.
>
> **Verification** - Inspect actual SigV4 fields using fixture credentials. Expect required signed headers and the configured expiration. Test foreign and expired tickets, size or MIME mismatch, and invalid image signatures using local fixtures.

### T12.2 - Express API and persistence

> **Prerequisites and files** - T11.1 and T12.1. Edit `server/app.ts`, `server/index.ts`, `server/posts.ts`, `server/app.test.ts` and `.env.example`.
>
> **Implementation** - Use Express 5 async routes and Firebase Admin Bearer verification. Validate JSON inputs before cloud calls. Persist authorUid, caption and verified CDN URL in a strict Mongoose 8 model with timestamps, a chronological compound index and idempotent upload ID. Return the existing client Post shape and require a moderator claim for verification changes.
>
> **Verification** - Run the HTTP integration suite with injected adapters. Expect 401 for invalid auth, 400 for bad signing metadata, 403 for forbidden verification, and one saved post across a repeated finalization.

### T12.3 - Bounded avatar support

> **Prerequisites and files** - T12.2. Edit `server/app.ts`, `server/storage.ts`, `server/app.test.ts`, `package.json` and `package-lock.json`.
>
> **Implementation** - Keep Multer at 2.5 or later. Mount one authenticated avatar-only multipart endpoint with memory limits on files, fields and concurrent processing. Validate MIME and image signature before storing the small buffer. Keep the evidence endpoint on direct PUT.
>
> **Verification** - Submit ordinary valid, oversized and media type mismatch fixtures. Expect success for valid content, 413 for size and 415 for mismatch, with no storage call on invalid inputs.

### T13.1 - Verify and document the sprint

> **Prerequisites and files** - T11.2 and T12.3. Edit `README.md`, project tooling and the test suite where needed.
>
> **Implementation** - Document local startup, browser and server credentials, API and bucket CORS, private staging expiration, CDN prefix and live verification requirements. Run lint, TypeScript, Vitest, build and Playwright. Scan the production bundle for test secret sentinels and capture the mock upload and test report.
>
> **Verification** - Expect all required checks to pass and no secret sentinels in browser assets. Label fixture evidence and verify any live claim independently.

### T13.2 - Audit and push

> **Prerequisites and files** - T13.1. Edit only `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Keep Sprint 2 planning first, then `feat(media)`, then `feat(api)`, then the audit. Add genuinely observed AI draft defects with exact excerpts, prompt references, detection, correction, retest and feature hashes. Push EX-1 after checking tracked paths.
>
> **Verification** - Expect a clean tree, matching local and remote EX-1 commits and an audit-only final commit. Check the GitHub Actions result for that revision.

## EX-2 Exercises 2.1 and 2.2 prompts

### T21.1 - Register typed component inspection

> **Prerequisites and files** - Existing React source. Add `agent/components.ts`, `agent/mcp.ts` and `agent/mcp.test.ts`.
>
> **Implementation** - Register explicit Zod v4 input and output schemas using the split MCP server SDK. List known UI components and read one by its registered path with a SHA-256 digest. Bound reads, guard the workspace boundary, and map expected read and validation failures to recoverable MCP tool results.
>
> **Verification** - List tools and exercise successful, unknown, missing and invalid requests. Expect a structured success result and an isError response for each expected tool failure.

### T21.2 - Serve stdio and local Streamable HTTP

> **Prerequisites and files** - T21.1. Add `agent/mcp-main.ts`, extend MCP tests and configure npm scripts.
>
> **Implementation** - Use the modern MCP v2 factory transports. Serve HTTP only on 127.0.0.1, check Host and Origin, and reject a mismatched Origin with 403. Route all diagnostics to stderr when serving stdio.
>
> **Verification** - Use the modern 2026-07-28 client and capture real subprocess stdout. Expect valid JSON-RPC frames, usable discovery, 403 on an Origin mismatch, and a successful read after a recoverable tool error.

### T22.1 - Collect Playwright and DevTools QA evidence

> **Prerequisites and files** - T21.2. Add `agent/browser-qa.ts` and connect it to the QA CLI.
>
> **Implementation** - Launch the installed Playwright and Chrome DevTools MCP servers with isolated browser state. Restrict QA to a fixed loopback sample page. Retrieve desktop and mobile accessibility snapshots. Collect console issues, request records and a performance trace. Label any LCP and INP results according to what the tools actually measured.
>
> **Verification** - Run the local sample and the evidence workflow. Expect source UI landmarks and named controls in the two snapshots and bounded console, network and trace output. Avoid inferring WCAG compliance from the snapshots alone.

### T22.2 - Build the bounded approval-aware Gemini loop

> **Prerequisites and files** - T21.1 and T22.1. Add `agent/qa-agent.ts`, `agent/repair.ts`, CLI entry points and focused tests.
>
> **Implementation** - Use the Gemini provider in ToolLoopAgent with isStepCount(20). Give the model MCP-backed read operations and a single repair tool. Render the exact patch and require explicit developer approval in the terminal before writing. Reject unknown paths, stale digests and ambiguous replacement text. Provide an optional native Google GenAI mode for a read-only Streamable HTTP MCP connection.
>
> **Verification** - Use a deterministic test model for the loop ceiling and approval tests. Expect denied, stale and invalid proposals to produce zero writes, and an approved proposal to update exactly the reviewed component.

### T23.1 - Audit, demonstrate and publish

> **Prerequisites and files** - T21.2 and T22.2. Update `README.md` and add the final `AI_FAILURE_AUDIT.md` entries.
>
> **Implementation** - Document local MCP commands, QA inputs, Gemini settings, patch review, and the limits of the recorded evidence. Record only reproduced draft failures with prompts, excerpts, detection, cause, correction, retest and correction hashes. Keep the planning, MCP, QA agent and audit commits separate on EX-2.
>
> **Verification** - Run local compile, lint, unit, application build and browser gates. Capture the real QA evidence and final CI status, and compare local and remote EX-2 heads.

## EX-3 subtask execution prompts

### T31.1 - Write hierarchical AGENTS guidance

> **Prerequisites and files** - EX-2 baseline. Update `AGENTS.md`, `src/AGENTS.md`, `server/AGENTS.md` and `agent/AGENTS.md`.
>
> **Implementation** - Put Node setup, required gate commands, English documentation style, boundary rules and PR evidence at the root. Add concise path-specific rules for React, Express and MCP. Explicitly state how deeper files refine shared guidance.
>
> **Verification** - Review a change in each directory and run the referenced commands as available. Expect clear scope and usable procedures.

### T31.2 - Audit local environment leaks without disclosing values

> **Prerequisites and files** - T31.1. Add `agent/audit-files.ts`, `agent/env-audit.ts` and cases in `agent/audit.test.ts`.
>
> **Implementation** - Enumerate entitled Git files using argument arrays. Enforce local containment and a bounded read size. Identify credential-like source literals, tracked private env paths and visible unignored env paths. Keep private env file contents outside the scanner and return only paths, lines, rule IDs and fixed descriptions.
>
> **Verification** - Plant synthetic values in a temporary Git fixture. Check that an ignored env is clean, visible and tracked private env files are flagged independently, and the report never contains fixture values.

### T31.3 - Audit semantic buttons through JSX

> **Prerequisites and files** - T31.1. Add `agent/button-audit.ts` and extend `agent/audit.test.ts`.
>
> **Implementation** - Parse JSX and detect clickable non-native elements, icon-only and empty native buttons, or broken pressed semantics. Accept labeled native actions, valid links, and accessible names from named content. Keep static findings separate from runtime checks.
>
> **Verification** - Cover a synthetic clickable div, unnamed button, invalid pressed state and compliant fixture. Expect stable rule IDs and source positions.

### T31.4 - Integrate MCP audits and required checks

> **Prerequisites and files** - T31.2 and T31.3. Edit `agent/audit-tools.ts`, `agent/audit-main.ts`, `agent/mcp.ts`, `agent/mcp.test.ts`, `agent/qa-agent.ts`, `agent/qa-main.ts`, `package.json` and `.github/workflows/ci.yml`.
>
> **Implementation** - Register check_env_leaks and audit_wcag_buttons on the existing v2 server. Return validated structuredContent with isError when findings exist. Run the audits locally and in CI, and expose them as read-only evidence in agent review. Keep CI on push, pull request and merge queue events with stable verification status.
>
> **Verification** - Run a fixture via MCP, the real-repo audit, TypeScript, ESLint, Vitest, the production build and Playwright. Execute the existing Playwright MCP snapshot flow against the sample feed.

### T32.1 - Create a source-checked skills brief

> **Prerequisites and files** - EX-2 baseline. Write `docs/CAREER_SKILLS_2026.md`.
>
> **Implementation** - Verify the Stanford, Stack Overflow, Octoverse, and State of JavaScript or React evidence. State the population, measure, year and scope where meaningful. Explain all six differentiators with concrete lab artifacts. Omit slide figures that cannot be substantiated.
>
> **Verification** - Follow the source links and confirm that all figures and interpretations match the primary evidence.

### T32.2 - Prepare the timed live defense

> **Prerequisites and files** - T31.4 and T32.1. Edit `docs/LIVE_DEFENSE.md` and `README.md`.
>
> **Implementation** - Write three 60-second exercises for the upload boundary, bounded AI debugging and PR ownership. Give each round a concrete artifact and pass condition. Label synthetic intent and real audit findings accurately.
>
> **Verification** - Confirm each command and source path on EX-3. Expect a runnable walkthrough and a clear evidence checklist.

### T33.1 - Audit and publish EX-3

> **Prerequisites and files** - T31.4 and T32.2. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Keep the planning, governance and QA, career and defense, and audit commits focused. Record each real defective draft with prompt, faulty output, root cause, correction test, and exact correction commit. Push EX-3 without modifying earlier exercise branches.
>
> **Verification** - Compare local and remote heads, inspect the final commit's path list, and report the observed CI result and artifact links.
