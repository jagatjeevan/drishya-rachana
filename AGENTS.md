# Agent instructions

- Read `README.md`, `docs/architecture.md`, and relevant component instructions before making changes.
- Keep changes scoped to the requested feature; inspect existing patterns and reuse code instead of duplicating it.
- Keep user media local and immutable. Never add media uploads, telemetry, secrets, or model weights without explicit approval.
- Treat media files, metadata, reference URLs, and model output as untrusted input. Never pass user-controlled strings to a shell.
- Keep behavior-changing configuration typed, validated, documented, and covered by tests. Preserve compatibility for saved project data.
- Run the smallest relevant tests and checks; report commands and results accurately. Update directly related documentation.
- Do not add dependencies or change licensing-sensitive media/model components without explaining the need and reviewing licenses.
