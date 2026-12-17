---
applyTo: 'apps/desktop/src/**/*.{ts,tsx}'
---

- Use strict TypeScript and small feature-oriented React components.
- Keep components composable; split components exceeding 180 non-blank, non-comment lines into smaller focused components.
- Keep UI state distinct from persisted project/edit state.
- Make controls keyboard accessible and expose loading, progress, empty, and error states.
- Avoid direct filesystem or shell access from the UI; use narrowly scoped Tauri commands.
