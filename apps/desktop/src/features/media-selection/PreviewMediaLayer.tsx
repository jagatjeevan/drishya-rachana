import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { MediaItem } from './timeline'

type PreviewMediaLayerProps = {
  item: MediaItem
  style: CSSProperties
  audioVolume: number
  filter: string
  isOutgoing: boolean
  isPlaying: boolean
  registerVideoElement: (id: number, element: HTMLVideoElement | null) => void
  onVideoLoaded: (id: number) => void
  onVideoTimeUpdate: (id: number) => void
  onVideoError: (id: number) => void
  onPlaybackError: () => void
  onRetryVideoPreview: (id: number) => void
}

export function PreviewMediaLayer({
  item,
  style,
  audioVolume,
  filter,
  isOutgoing,
  isPlaying,
  registerVideoElement,
  onVideoLoaded,
  onVideoTimeUpdate,
  onVideoError,
  onPlaybackError,
  onRetryVideoPreview,
}: PreviewMediaLayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [imageError, setImageError] = useState(false)
  const setVideoRef = useCallback(
    (element: HTMLVideoElement | null) => {
      videoRef.current = element
      registerVideoElement(item.id, element)
    },
    [item.id, registerVideoElement],
  )

  useEffect(() => {
    const video = videoRef.current
    if (
      !video ||
      item.kind !== 'video' ||
      item.previewStatus === 'converting' ||
      item.previewStatus === 'failed'
    ) {
      return
    }

    if (
      video.readyState >= HTMLMediaElement.HAVE_METADATA &&
      item.trimEnd !== null &&
      (video.currentTime < item.trimStart || video.currentTime >= item.trimEnd)
    ) {
      video.currentTime = item.trimStart
    }

    if (!isPlaying) {
      video.pause()
      return
    }

    void video.play().catch(onPlaybackError)
    return () => video.pause()
  }, [
    isPlaying,
    item.duration,
    item.id,
    item.kind,
    item.previewStatus,
    item.previewUrl,
    item.trimEnd,
    item.trimStart,
    onPlaybackError,
  ])

  useEffect(() => {
    if (videoRef.current) videoRef.current.volume = audioVolume
  }, [audioVolume])

  return (
    <div
      className={`preview-layer${isOutgoing ? ' preview-layer-outgoing' : ''}`}
      style={style}
      aria-hidden={isOutgoing}
    >
      {item.kind === 'video' && item.previewStatus === 'converting' ? (
        <p className="preview-media-unavailable" role="status">
          Preparing a compatible local video preview…
        </p>
      ) : item.kind === 'video' && item.previewStatus === 'failed' ? (
        <div className="preview-media-unavailable">
          <p role="alert">{item.previewError}</p>
          <button
            className="preview-retry"
            type="button"
            onClick={() => onRetryVideoPreview(item.id)}
          >
            Retry preview conversion
          </button>
        </div>
      ) : item.kind === 'video' ? (
        <video
          ref={setVideoRef}
          src={item.previewUrl}
          playsInline
          preload="metadata"
          aria-label={`Preview ${item.file.name}`}
          style={{ filter }}
          onLoadedMetadata={() => onVideoLoaded(item.id)}
          onTimeUpdate={() => onVideoTimeUpdate(item.id)}
          onError={() => onVideoError(item.id)}
        />
      ) : imageError ? (
        <p className="preview-media-unavailable" role="status">
          {/image\/hei[cf]/i.test(item.file.type) || /\.hei[cf]$/i.test(item.file.name)
            ? 'HEIC/HEIF previews are not supported in this browser.'
            : 'This photo format could not be previewed.'}{' '}
          Your original remains unchanged.
        </p>
      ) : (
        <img
          src={item.previewUrl}
          alt={`Preview ${item.file.name}`}
          style={{ filter }}
          onError={() => setImageError(true)}
        />
      )}
    </div>
  )
}
