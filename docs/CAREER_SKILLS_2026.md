# Exercise 3.2 - Web developer skills in 2026

A small CRUD app or CSS clone can show baseline fluency. A stronger portfolio shows how you chose the architecture, what can fail, and how you proved the fix. Routine code generation is common enough that explaining and verifying the result carries more information than showing the happy path alone.

## What the sources measure

- Stack Overflow's 2026 survey reports that 69.3% of respondents to its workflow question currently use AI for generating code in a familiar area. On a separate trust question, 48% of 14,304 respondents chose trust when they can easily verify the output. These describe reported use and conditional trust, respectively. [Stack Overflow 2026 AI data](https://survey.stackoverflow.co/2026/ai/data)
- TypeScript ranked first by contributors on GitHub in Octoverse 2026, ahead of Python and JavaScript. The ranking covers GitHub activity. [GitHub Octoverse 2026](https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/)
- State of React 2025 recorded 2,011 Zod selections among 2,564 respondents to its multi-select schema-library question, about 78.4%. State of JavaScript 2025 reported that 98% of responding Vite users had a positive opinion of it. The results describe these survey populations. [State of React 2025](https://2025.stateofreact.com/en-US/other-tools/) [State of JavaScript 2025 awards](https://2025.stateofjs.com/en-US/awards/)
- PostgreSQL was selected by 57.9% of respondents to Stack Overflow's 2026 database-use question. This supports practicing SQL schema and query design as a transferable skill. [Stack Overflow 2026 technology data](https://survey.stackoverflow.co/2026/technology/data)
- Stanford's August 2026 working paper, using US ADP payroll data through June 2026, estimates employment among 22-to-25-year-olds in AI-exposed occupations at 19% below a comparison trajectory based on less-exposed peers. The authors characterize this as descriptive evidence. [Stanford Digital Economy Lab working paper](https://digitaleconomy.stanford.edu/app/uploads/2026/08/Canaries_August2026.pdf)

## Six skills and evidence to show in an interview

### 1. Strict typing and runtime contracts

TypeScript checks code inside the application. Zod checks external data as it arrives. Explain why a type assertion cannot validate a Pusher event, request body, or upload response. Show the shared schema, then run a regression that rejects invalid input before any provider call. [Media schema](../shared/media.ts) [API regression](../server/app.test.ts)

### 2. Modern component architecture

Explain ownership of form, session, and feed state. Show why auth subscription lifetime is independent of dialog fields and how stable IDs preserve component identity during Pusher updates. In React and Vite, demonstrate cleanup and late-snapshot tests. In a framework such as Next.js, also explain which components run on the server or in the browser and how that determines access to secrets. [Feed regressions](../src/feed.test.ts) [Session and Pusher lifecycle tests](../src/lifecycle.test.tsx)

### 3. Backend security and persistence

Walk through authentication, authorization, file validation, and durable metadata separately. Show 401 before signing, 403 on an unauthorized mutation, and a retry preserving one metadata record. The lab uses Firebase and MongoDB. In a PostgreSQL project, apply the same ownership constraints, unique request key and indexed read requirements in SQL. Explain how CSRF risk changes when the browser sends session credentials automatically. [Express contract tests](../server/app.test.ts)

### 4. CI/CD and observability

Show a failing regression, a reviewed correction, and CI evidence for that revision. The lab includes local browser traces. In a deployed portfolio project, demonstrate a redacted error event or correlated trace and explain retention and user-data handling. DORA's ROI framework accounts for downstream verification and rework alongside coding-speed gains. [Lab CI workflow](../.github/workflows/ci.yml) [DORA AI-assisted development ROI report](https://dora.dev/ai/roi/report/)

### 5. AI verification discipline

Show one prompt, an exact error in the draft, the mechanism behind the problem, and the retest. Explain how you decided between tightening the prompt, adding a reproducer, and making a manual code correction. Demonstrate the approval boundary before an agent changes source. [AI failure audit](../AI_FAILURE_AUDIT.md) [Patch review tests](../agent/qa-agent.test.ts)

### 6. MCP tooling and accessibility

Demonstrate an MCP audit returning typed findings and a recoverable error on a planted defect. Then use a rendered view to check keyboard access, accessible names, and focus. Explain how static and rendered evidence complement each other and which user journeys your checks cover. [MCP audit fixtures](../agent/audit.test.ts) [Browser accessibility tests](../tests/exercises.spec.ts) [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
