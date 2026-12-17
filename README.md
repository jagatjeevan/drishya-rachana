# Drishya Rachana

A local-first desktop application for turning selected photos and video clips into an editable, reference-guided short video. Media processing is intended to run on the user's computer.

## Status

The desktop workspace has a compact editor with a horizontal photo/video timeline, per-clip transitions, a centered responsive preview, photo auto-enhance and adjustment controls, and preview filters for videos. Photo adjustments stay attached to their timeline clips; batch enhancement updates those same previews and exports successful copies together as a ZIP without changing originals. Video filters are currently preview-only. Photos start at 3 seconds and can be adjusted individually. Videos up to 512 MB unsupported by the WebView can be converted into temporary local previews with system FFmpeg; this requires an FFmpeg build with `libx264` and does not modify the source. Edit choices are session-only; project persistence, standalone video batch enhancement/export, Auto-Magic analysis, and reel export are not implemented yet.

## Tech stack

- Tauri 2 desktop shell
- React, TypeScript, and Vite frontend
- Rust local application backend
- Python media-analysis worker
- SQLite project metadata
- FFmpeg media processing

## Prerequisites

- macOS, Windows, or Linux (initial development currently targets macOS)
- Node.js 22 and npm
- Rust stable toolchain and platform-specific Tauri prerequisites
- Python 3.12+

See the [contribution guide](CONTRIBUTING.md) for setup and checks.

To preview video formats not supported by the desktop WebView, install system FFmpeg with H.264 (`libx264`) encoding support. On macOS, `brew install ffmpeg` is one option.

## Privacy direction

The application is designed for local processing. Do not add media uploads, analytics, or telemetry without an explicit product and privacy review. Never commit user media, credentials, signing keys, or model weights.

## Project documentation

- [Architecture](docs/architecture.md)
- [Product requirements](docs/product-requirements.md)
- [Development plan](docs/roadmap.md)
- [Security policy](SECURITY.md)

## License

Repository licensing has not been selected yet. Review `LICENSE` and third-party dependency/model licenses before redistributing this project or packaged binaries.
