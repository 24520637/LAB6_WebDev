# Lab 6 | Himass & TanVuu Evidence Feed

UIT - VNUHCM / S3T. Sprint 1, Exercises 0.1 and 0.2.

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
- **Upload** checks file size and MIME before requesting credentials or a ticket. The client uses browser FormData and allows Fetch to serialize its boundary. Heavy image bytes go directly to the signed Cloudinary image endpoint. The post enters the feed only after the signed-in API finalizes and returns a valid post.
- **Verification** is enabled for sessions with the Firebase custom claim `moderator: true`. The API must enforce that claim on every verification mutation.

## External integration contract

The exercise ships the frontend. Configure Firebase email/password auth and authorized domains, a Pusher channel app, and an evidence API that implements these contracts. With a separate API origin, allow the frontend origin and the Authorization and Content-Type request headers. Use HTTPS for hosted deployments.

- `GET /posts` returns `{ posts: PostProps[], stories: StoryProps[] }`. Provide newest-first posts. Each post carries `_id`, `author`, `caption`, ISO `createdAt`, `verified`, and an optional HTTPS `imageUrl`. Stories carry `_id`, `title`, and ISO `createdAt`.
- `POST /uploads/sign` accepts `{ mime, bytes }` and returns `{ uploadUrl, fields: { api_key, timestamp, signature, public_id } }`. The signer assigns a unique public ID, binds it to the uploader, limits ticket lifetime, and restricts valid formats and size at the trusted boundary. Cloudinary requires the signed fields and file in the provider request. [Cloudinary upload signatures](https://cloudinary.com/documentation/authentication_signatures)
- `POST /posts` accepts `{ caption, publicId }` and returns a single saved `PostProps`. Verify asset ownership, type, size, and upload ticket before writing. Make finalization idempotent by ticket or public ID and retire orphaned uploads.
- `PATCH /posts/:id/verification` accepts `{ verified }` and returns the saved `PostProps`. Return 401 for a missing or invalid Firebase ID token and 403 for a valid token without the moderator claim. All three mutation endpoints require a Bearer ID token. [Firebase Auth on the web](https://firebase.google.com/docs/auth/web/get-started-react)
- Publish `post-created`, `post-updated` and `story-created` on `evidence-feed` after the associated write succeeds. Event bodies use the corresponding entity schema without a wrapper. This public channel must only carry information approved for public display. [Pusher events](https://pusher.com/docs/channels/using_channels/events/)

## Check

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

CI runs these checks on pushes and pull requests. Automated accessibility checks cover the rendered sample feed and auth dialog. External services require deployment configuration and a live smoke test. The full deck and its exact Slide 23 contract were not available, so the schema follows the supplied exercise images and summary.

The local Chrome run passed all three Playwright cases. Lighthouse 13.6 reported 100/100 for accessibility on the production sample feed on December 18, 2026. The Lighthouse score applies to that rendered page.

See [PROJECT_RULES.md](PROJECT_RULES.md), [TASK_DECOMPOSITION.md](TASK_DECOMPOSITION.md), [AI_PROMPTS.md](AI_PROMPTS.md) and [AI_FAILURE_AUDIT.md](AI_FAILURE_AUDIT.md).
