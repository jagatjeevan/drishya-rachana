# Roadmap

Deliver the application in small, testable phases. The detailed product goals,
KPIs, UI target, module responsibilities, and acceptance criteria are in
[Product Requirements](./product-requirements.md).

1. **Current prototype:** Local media selection, ordering, video trims,
   adjustable photo durations, photo controls, video preview filters,
   cut/crossfade/fade/wipe/slide/zoom transitions, full-edit preview, and
   in-place local photo-batch enhancement with ZIP download are available.
   Video filters are preview-only. Unsupported video preview conversion is
   local and requires system FFmpeg in the desktop app.
2. **First saved reel:** Add a versioned, persistent edit recipe and reliable
   local export with progress, cancellation, validation, and error recovery.
3. **Responsive editor:** Build the target canvas and multi-track timeline,
   preserving desktop keyboard/pointer workflows and adding touch controls.
4. **Batch enhancement (in progress):** Complete the photo workflow with
   native destination selection and clearer failed-item management, then add
   one-click standalone video enhancement and export. Keep these outputs
   separate from reel creation.
5. **Auto-Magic MVP:** Propose clip order, vertical crops, and reversible basic
   color adjustments; measure the draft-generation target against a published
   benchmark set.
6. **Advanced polish:** Add local beat synchronization, optional user-controlled
   beauty effects, filters, captions, and opt-in local KPI counters.
7. **Hardening:** Complete accessibility, performance, project migration,
   privacy, and platform packaging checks.

The 10-second goal applies to a benchmarked first draft after media selection,
not arbitrary media import or final rendering. The under-90-second TTFE target
requires an agreed benchmark device and media set. Social publishing, post
analytics, cloud processing, and default telemetry remain out of scope pending
separate design and approval.
