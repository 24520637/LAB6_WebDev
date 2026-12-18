# MCP and QA agent instructions

Inherit the root AGENTS.md. These instructions apply to all files in agent.

- Use the split MCP v2 SDK and Zod v4. Keep stdio stdout for JSON-RPC, use loopback HTTP with host and origin checks, and return structured, recoverable results.
- Limit auditors to local source with bounded reads. Keep secret values, source excerpts and absolute paths out of findings. Plant only synthetic defects in disposable test directories.
- Keep browser evidence on the local sample. Retain the 20-step model bound and require explicit approval of the displayed patch before changing a source file.
- Run `npm test` for protocol and fixture checks and `npm run audit:workspace` for the clean checkout. Use the sample and observation commands for live local browser evidence.
