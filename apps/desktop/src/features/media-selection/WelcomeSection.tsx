type WelcomeSectionProps = {
  onChooseMedia: () => void
}

export function WelcomeSection({ onChooseMedia }: WelcomeSectionProps) {
  return (
    <section className="welcome">
      <div className="eyebrow">YOUR CREATIVE WORKSPACE</div>
      <h1>
        Make a story
        <br />
        <em>worth watching.</em>
      </h1>
      <p className="intro">
        Bring your photos and videos together. Shape the moments, set the pace, and make the final
        cut yours.
      </p>
      <button className="primary-button" type="button" onClick={onChooseMedia}>
        <span aria-hidden="true">＋</span> Choose photos and videos
      </button>
      <p className="setup-note">
        Selections last for this workspace session. Your originals stay on this device and are never
        modified.
      </p>
      <p className="format-note">
        <strong>Supported files</strong>
        <span>
          Photos: JPG/JPEG, PNG, GIF, WebP, BMP, AVIF, and SVG. HEIC/HEIF previews may not be
          available in every browser.
        </span>
        <span>
          Video: MP4 (H.264/AAC) and WebM (VP8/VP9) preview directly in most browsers. Other videos
          up to 512 MB can be converted locally in the desktop app when FFmpeg with H.264 support is
          installed.
        </span>
      </p>
    </section>
  )
}
