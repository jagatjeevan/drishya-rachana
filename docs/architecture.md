# Architecture

## Local-first boundary

```mermaid
flowchart LR
    UI[React + TypeScript UI] --> CORE[Tauri 2 / Rust backend]
    CORE --> DB[(SQLite project metadata)]
    CORE --> FS[(Local originals, cache, exports)]
    FS --> ANALYSIS[Python analysis worker]
    ANALYSIS --> SCENE[OpenCV / PySceneDetect]
    ANALYSIS -. optional .-> ASR[Local Whisper]
    CORE --> RENDER[FFmpeg process]
    DB --> RENDER
    FS --> RENDER
    RENDER --> EXPORT[Local MP4 export]
    EXPORT --> UI
```

All processing is intended to run on the user's computer. Original media remains unchanged; projects store source references and versioned edit decisions. Instagram reference links are not scraped or used to download other users' content.

The desktop preview may use a temporary, low-resolution H.264 copy in the app cache when the WebView cannot decode a selected video. This conversion runs through an installed FFmpeg executable and never overwrites the original.

## Component responsibilities

- `apps/desktop/src`: interface and presentation state.
- `apps/desktop/src-tauri`: validated commands, local persistence, job lifecycle, and process orchestration.
- `apps/desktop/src/features/media-selection/photoEnhancer.ts`: local browser-canvas photo processing; `photoArchive.ts` packages completed copies for one ZIP download. Per-clip adjustment settings drive both the timeline/preview filters and batch exports. These states remain in memory and keyed to the selected media item; originals are not replaced or uploaded.
- `workers/media-analysis`: deterministic media inspection and candidate analysis; no network upload.
- `packages/edit-contract`: versioned interchange schema for saved project/edit decisions.
- `configs`: typed defaults and configuration, not feature/business logic.

The first release should not require an account, cloud service, or telemetry. Publishing and engagement analytics are explicitly deferred.
