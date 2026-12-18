# Sprint 3 live defense

Prepare three rounds of 60 seconds each. Have the sample app, a local test terminal, and EX-3 history ready. Use fictional data and synthetic defect fixtures in the demonstration.

## Round 1 - Architecture and security without AI

- **First 20 seconds** - Draw browser, Express, private R2 staging, CDN publication, and MongoDB. The browser submits a Firebase Bearer token and metadata to Express. It sends image bytes directly to R2.
- **Next 25 seconds** - Explain the two grants. The 120-second presigned PUT binds content type, length, and create-only semantics. The finalization ticket binds the owner, declared metadata, and expiry. The server checks staged metadata and image signature before copying to the CDN bucket.
- **Last 15 seconds** - Explain why MongoDB stores post metadata and how the bounded avatar route differs from the evidence upload. State which checks require a configured provider.
- **Pass condition** - Point to both credential boundaries and explain how malformed metadata, unauthorized finalization, and unverified bytes are rejected. [Signing and publication](../server/storage.ts) [Authenticated routes](../server/app.ts)

## Round 2 - Bounded AI debugging with screen sharing

- **First 15 seconds** - State the failing observable behavior and run a focused reproduction. For a feed state bug, use `npx vitest run src/feed.test.ts`. For an unnamed button, use `npx vitest run agent/audit.test.ts` to show the temporary fixture and redacted MCP finding.
- **Next 25 seconds** - Ask the AI for one hypothesis tied to a specific function or JSX element and request a minimal diff. Inspect the diff before approval and keep changes confined to the affected boundary.
- **Last 20 seconds** - Rerun the same focused check and explain the result. For the feed, a late initial snapshot preserves the newer delta, and a repeated ID still renders one row.
- **Pass condition** - Explain the failure and retest from first principles. The fixture plants a defect for rehearsal. The audit records actual draft failures. [Feed merge tests](../src/feed.test.ts) [Audit fixture tests](../agent/audit.test.ts)

## Round 3 - Commit and PR ownership

- **First 15 seconds** - Open EX-3 history and name the planning, governance and verification, career and defense, and audit commits.
- **Next 30 seconds** - Explain why the MCP server uses strict tool schemas, bounded file reads, and recoverable structured findings. Explain Git-backed environment scope and how reports avoid exposing raw secrets. Show the rendered accessibility evidence and the corresponding CI gate.
- **Last 15 seconds** - Trace one audit entry from the prompt to the draft, cause, correction commit, and retest. State any live deployment and accessibility coverage limits.
- **Pass condition** - Tie the claimed behavior to a specific commit and an observed test result. [Workflow](../.github/workflows/ci.yml) [Audit record](../AI_FAILURE_AUDIT.md)
