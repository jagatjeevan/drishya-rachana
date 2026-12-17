---
applyTo: 'apps/desktop/src-tauri/**/*.rs'
---

- Validate all command inputs and return actionable errors.
- Keep Tauri capabilities minimal; do not expose arbitrary shell execution.
- Use asynchronous, cancellable job handling for long media operations.
- Never interpolate user-controlled values into shell command strings.
