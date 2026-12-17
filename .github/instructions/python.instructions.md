---
applyTo: 'workers/media-analysis/**/*.py'
---

- Keep analysis deterministic where practical and isolate feature logic.
- Validate media paths and bound resource use.
- Return structured results/errors; do not silently skip failed inputs.
- Do not upload source media or introduce hosted inference dependencies.
