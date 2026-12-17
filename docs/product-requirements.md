# Product Requirements

## Product direction

Drishya Rachana helps casual creators, influencers, and small-business social
media managers enhance individual photos or videos in batches, or turn selected
media into a polished, editable vertical reel without requiring keyframe or
color-grading expertise. The user remains in control: automatic choices are
previews and edit decisions, not destructive changes to source media.

The product is local-first. Selected media, analysis, preview conversion,
project data, and exports stay on the user's device. Do not upload media, add
default telemetry, scrape reference links, or bundle model weights without
separate product, privacy, and licensing approval.

## Business goals and measurable definitions

### Value proposition

“Zero-to-Reel in 10 Seconds” refers to producing the first editable draft and
preview after media selection completes. It does not promise that importing
arbitrarily large files, analyzing them, or rendering a final export always
finishes in ten seconds.

The draft-generation target is at most 10 seconds for a published benchmark
set on the declared minimum-supported desktop. The benchmark must include cold
and warm runs and report source count, total video duration, file sizes, and
hardware. Show progress and preserve manual control when a project exceeds
that benchmark.

### KPIs

| KPI                         | Definition                                                                                                                            | Measurement constraint                                                                                                                                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Time-to-First-Export (TTFE) | Time from first app launch to the first successfully saved local MP4. Target: under 90 seconds for the standard onboarding benchmark. | Publish the benchmark media set and minimum-supported hardware. Report median and p90 separately; do not infer success from a started render.                                                                                                                         |
| Auto-Magic adoption         | Eligible editing sessions with at least one Auto-Magic activation divided by eligible sessions that contain supported media.          | Measure in usability tests or with an explicitly opt-in, on-device counter. No default network telemetry.                                                                                                                                                             |
| Export completion rate      | Local export jobs that reach their defined success state divided by export jobs started.                                              | Segment reel, photo-batch, and video-batch jobs. For a batch, report successful files and whether every eligible item completed; track partial, cancelled, and failed jobs separately. “Shared” is not part of this KPI until a separate sharing feature is approved. |

These are product targets, not claims about the current prototype. Instrumentation
must remain local and opt-in; aggregate data may leave the device only after
explicit user action and privacy review.

## Implementation modules for coding agents

### 1. Auto-Magic Engine

**Responsibility:** Create a proposed edit from user-selected local media and
return a versioned, reversible edit recipe for the timeline and renderer.

**Capabilities:**

- Select useful moments and propose pacing for a short vertical story.
- Propose subject-aware 9:16 crops and local color adjustments.
- Synchronize proposed cuts to a user-selected local audio track when beat
  analysis is available.
- On an explicit Auto-Magic action, propose conservative skin smoothing that
  the user can compare and adjust. Keep teeth brightening and face reshaping
  (including FaceSlim) as separate controls, off by default, and never apply
  them automatically.
- Do not identify people or retain biometric templates.
- Provide progress, cancellation, per-effect controls, and a before/after
  comparison. The user can reject or edit every suggestion before export.
- Support two distinct outputs: standalone enhanced assets and an editable reel.
  Do not concatenate videos or create a reel when the user chose standalone
  enhancement.

**Acceptance:** Originals remain byte-for-byte unchanged; the output is a
reviewable edit recipe; the engine works without network access; unavailable
analysis or models produce an actionable error rather than a success-shaped
fallback. Measure the 10-second target against the published benchmark.

### Standalone photo enhancement

- The user can select one photo or a batch, then process all selected photos
  with one **Enhance Selected Photos** action.
- Apply the chosen enhancement preset consistently across the batch while
  adapting processing to each image. Show per-file progress, previews, errors,
  and retry controls; allow failed items to be removed without losing completed
  results.
- Provide one **Export All Enhanced Photos** action that saves all successful
  outputs to one user-chosen destination. Report partial completion clearly.
- Save enhanced copies as separate files with collision-safe names; never
  overwrite or modify originals. Preserve source dimensions, aspect ratio, and
  format by default; crop or format conversion requires an explicit user
  choice.

### Standalone video enhancement

- The user can select one video or a batch, then process them with one
  **Enhance Selected Videos** action.
- Enhance each selected video as a separate output. Use supported local
  adjustments such as color and optional user-enabled beautification. Preserve
  audio, duration, and aspect ratio unless the user explicitly changes them.
- Show per-file progress, cancellation, preview, error, and retry states. Do
  not report the batch as fully complete if any eligible video failed.
- Provide **Export Enhanced Video(s)** to save one or all completed outputs to
  a user-chosen destination in one operation. Use collision-safe filenames and
  never overwrite or modify the source.
- Keep standalone enhancement separate from reel creation: beat-sync, clip
  ordering, transitions, and combining multiple videos apply only when the
  user chooses the reel workflow.

For both workflows, limit concurrent processing to protect memory and storage.
“Download” in the desktop app means saving/exporting locally; it does not
upload files to a service.

### 2. Timeline & Canvas

**Responsibility:** Present the proposed edit in a responsive 9:16 preview and
make every edit decision reviewable and adjustable.

**Capabilities:**

- Fixed-center playhead with scrollable, selectable tracks.
- Video/photo track with trim handles, reordering, and transition controls.
- Optional local audio track and text/sticker overlay track.
- Canvas crop ratios of 9:16, 4:5, and 1:1, with center/snap guides.
- Touch pinch-to-zoom and pan where available, with mouse, trackpad, keyboard,
  and accessible control alternatives.
- A horizontally scrollable toolbar for Magic, Crop, Adjust, Beautify, Filters,
  and Text. Show only effects that are implemented and available.

Track heights in the UI brief (32/56/32 px) are visual starting points, not
fixed constraints; preserve usable touch targets and adapt to the viewport.
Timeline edits must update the same versioned recipe consumed by Auto-Magic
and Export.

### 3. Export Pipeline

**Responsibility:** Render the reviewed edit into a local file and report
reliable completion state.

**Capabilities:**

- MP4/H.264 output with 720p and 1080p presets; expose 4K only when source and
  device capability checks pass.
- Destination selection, progress, cancellation, actionable errors, and retry.
- Write to a temporary output and publish the final file only after validation;
  never overwrite source media.
- Keep the edit recipe and preview separate from the final rendered output.

**Acceptance:** A successful export means a validated, non-empty file exists at
the chosen destination. Failed or cancelled renders must not be reported as
completed, and temporary files must be cleaned up safely.

## Main editor screen

The target screen is `ReelEditorMain`. The target visual theme is dark:
background `#0D0D0F`, surfaces `#1C1C21`, and an accent gradient based on
`#FF2E93`.

- **Header:** Back/close control on the left, 720p/1080p/4K resolution selector
  in the center, and a gradient Export action on the right. Warn before leaving
  if there are unsaved project changes.
- **Viewport:** Responsive 9:16 canvas, crop and center-snap guides, zoom and
  pan. Place Auto-Magic at the bottom-center of the canvas and show progress
  while it runs. The before/after control must work with touch and non-touch
  input.
- **Timeline:** Fixed-center playhead and scrollable audio, video/photo, and
  overlay tracks. Provide keyboard-accessible alternatives to drag, pinch, and
  pan gestures.
- **Batch actions:** When standalone assets are selected, expose
  **Enhance Selected Photos** or **Enhance Selected Videos**, followed by a
  single export action for completed outputs. Keep these actions distinct from
  **Create Reel** and its final **Export**.
- **Toolbar:** Scrollable Magic, Crop, Adjust, Beautify, Filters, and Text
  actions. Magic opens a 0-100% intensity control; Crop offers 9:16, 4:5, and
  1:1 plus optional subject lock; Adjust exposes brightness, contrast,
  saturation, warmth, and sharpen; Beautify exposes Smooth, Brighten, Teeth,
  and FaceSlim with face-shape controls off by default; Filters uses a
  horizontal LUT carousel; Text opens animated reel captions. Controls must be
  reversible and must not imply that unavailable processing has been applied.

The current application is a desktop prototype with a light theme and does not
yet implement this screen. Treat this section as the target specification, not
as a description of shipped behavior. Retain desktop pointer/keyboard support;
touch interaction is an additional responsive mode, not a mobile-only
assumption.

## Current alignment

The prototype supports local media selection, ordering, video trims, per-photo
duration, cut/crossfade/fade/wipe/slide/zoom transitions, a responsive preview,
and per-clip photo adjustments and video preview filters. Photo settings are
keyed to their timeline clips, so selecting, reordering, and previewing a clip
uses the same in-memory settings. Batch photo enhancement updates each clip in
place, reports errors with retry controls, and packages successful copies into
one ZIP using the selected output format. Video filters are preview-only until
video export is implemented. The prototype does not yet provide native
destination selection, standalone video batch enhancement/export, project
persistence, Auto-Magic analysis/enhancement, audio or overlay tracks, the
target dark editor screen, or final reel export. Unsupported video preview
conversion uses installed system FFmpeg in the desktop app only.

## Delivery order

1. Establish a versioned, saveable edit recipe and a dependable local export
   pipeline; this enables TTFE and export-completion measurement.
2. Build the responsive Timeline & Canvas around the existing preview and
   non-destructive edit decisions.
3. Deliver one-click standalone photo/video enhancement and batch export, with
   per-file progress, partial-failure handling, and collision-safe outputs.
4. Deliver an Auto-Magic reel vertical slice: proposed clip order, 9:16 crop,
   and reversible basic color adjustments, with benchmarked progress and
   preview.
5. Add local beat synchronization, then optional user-controlled beauty
   effects and additional filters/text treatments after user review,
   performance, and privacy criteria are met.
6. Add opt-in local KPI instrumentation and platform/accessibility hardening.

Social publishing, post analytics, cloud media processing, and default
telemetry remain out of scope unless separately approved.
