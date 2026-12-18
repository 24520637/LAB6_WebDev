# React frontend instructions

Inherit the root AGENTS.md. These instructions apply to all files in src.

- Use React 19 createRoot, strict TypeScript and semantic UI elements. Give buttons accessible names, preserve stable entity keys, and clean up subscriptions, timers and active requests.
- Keep Firebase Admin and storage credentials outside the browser. Vite environment values must be public. Validate provider and API responses before state updates.
- Use `npm run audit:workspace` for the JSX preflight and `npm run test:e2e` for rendered accessibility and critical interactions. Confirm a static finding against the rendered UI when the name or state is dynamic.
