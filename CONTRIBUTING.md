# Contributing

## Prerequisites

Install Node.js 22, npm, Rust stable (including `rustfmt` and `clippy`), Python 3.12+, and FFmpeg. Tauri may require additional platform-specific dependencies; see the official Tauri prerequisites for your operating system.

## Setup

```sh
npm install
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e "workers/media-analysis[dev]"
```

For frontend development:

```sh
npm run dev
```

For the Tauri desktop shell, after Rust and platform prerequisites are installed:

```sh
npm run tauri:dev
```

## Quality checks

Run the relevant checks before opening a pull request:

```sh
npm run check
npm run python:lint
npm run python:test
npm run rust:fmt
npm run rust:lint
```

Keep changes focused. Add tests for behavior, preserve original media, and update docs/config when behavior changes. Do not put user media, credentials, API tokens, signing keys, or downloaded model weights in Git.

## Pull requests

- Explain the behavior change and how it was verified.
- Include screenshots for visible UI changes where useful.
- Call out dependency, license, privacy, and project-format changes.
- Keep media test fixtures synthetic or explicitly licensed and small.
