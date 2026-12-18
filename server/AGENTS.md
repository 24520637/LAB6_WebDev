# Evidence API instructions

Inherit the root AGENTS.md. These instructions apply to all files in server.

- Keep Express 5 routes typed and validate request data before contacting providers. Verify Firebase Bearer credentials for mutations and enforce moderator or ownership checks where applicable.
- Keep media bytes on the direct storage path except for the bounded avatar route. Preserve signed header requirements, expiration, immutable publication and metadata-only post persistence.
- Run `npm test` for request, signing and persistence-boundary fixtures. Identify which provider behaviors still require a credentialed environment.
