import { Icon } from './Icon'

type WorkspaceHeaderProps = {
  onChooseMedia: () => void
}

export function WorkspaceHeader({ onChooseMedia }: WorkspaceHeaderProps) {
  return (
    <header className="topbar">
      <a className="brand" href="#workspace" aria-label="Drishya Rachana Studio">
        <span className="brand-mark" aria-hidden="true">
          दृ
        </span>
        <span>Drishya Rachana</span>
      </a>
      <div className="topbar-actions">
        <details className="format-disclosure">
          <summary aria-label="Supported media formats" title="Supported media formats">
            <Icon name="info" />
          </summary>
          <div className="format-popover">
            <strong>Supported media</strong>
            <span>Photos: JPG/JPEG, PNG, GIF, WebP, BMP, AVIF, and SVG.</span>
            <span>Videos: MP4 and WebM preview directly in most browsers.</span>
            <span>Other videos up to 512 MB need desktop FFmpeg with H.264 support.</span>
          </div>
        </details>
        <span className="local-badge" title="Your media stays on this device">
          <span className="status-dot" />
          Local
        </span>
        <button className="primary-button add-media-button" type="button" onClick={onChooseMedia}>
          <Icon name="upload" />
          Add media
        </button>
      </div>
    </header>
  )
}
