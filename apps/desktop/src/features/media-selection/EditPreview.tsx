import type { CSSProperties } from 'react'
import { Icon } from '../../components/Icon'
import { PreviewMediaLayer } from './PreviewMediaLayer'
import type { EditPlayback } from './useEditPlayback'
import { formatDuration, getMediaDuration, type MediaItem, type TransitionType } from './timeline'

type EditPreviewProps = {
  items: MediaItem[]
  timelineDuration: number | null
  playback: EditPlayback
  onPrepareVideoPreview: (id: number) => void
  filtersByItemId: Record<number, string>
}

function getTransitionStyle(
  transition: TransitionType,
  progress: number,
  isOutgoing: boolean,
): CSSProperties {
  if (transition === 'crossfade') {
    return { opacity: isOutgoing ? 1 - progress : progress, zIndex: isOutgoing ? 1 : 2 }
  }
  if (transition === 'fade-black') {
    const opacity = isOutgoing ? Math.max(0, 1 - progress * 2) : Math.max(0, (progress - 0.5) * 2)
    return { opacity, zIndex: isOutgoing ? 1 : 2 }
  }
  if (transition === 'wipe') {
    return isOutgoing
      ? { opacity: 1, zIndex: 1 }
      : { opacity: 1, zIndex: 2, clipPath: `inset(0 ${100 - progress * 100}% 0 0)` }
  }
  if (transition === 'slide') {
    const offset = isOutgoing ? -progress * 100 : (1 - progress) * 100
    return { opacity: 1, zIndex: isOutgoing ? 1 : 2, transform: `translateX(${offset}%)` }
  }
  if (transition === 'zoom') {
    const scale = isOutgoing ? 1 + progress * 0.12 : 1.12 - progress * 0.12
    return {
      opacity: isOutgoing ? 1 - progress : progress,
      zIndex: isOutgoing ? 1 : 2,
      transform: `scale(${scale})`,
    }
  }
  return { opacity: 1, zIndex: isOutgoing ? 1 : 2 }
}

export function EditPreview({
  items,
  timelineDuration,
  playback,
  onPrepareVideoPreview,
  filtersByItemId,
}: EditPreviewProps) {
  const item = playback.currentItem
  const duration = item ? getMediaDuration(item) : null
  const outgoing = playback.outgoingItem
  const transition = outgoing && item ? item.transitionBefore : 'cut'
  const outgoingStyle = getTransitionStyle(transition, playback.transitionProgress, true)
  const currentStyle = getTransitionStyle(transition, playback.transitionProgress, false)

  return (
    <section className="edit-preview" aria-label="Edit preview">
      <div className="preview-heading">
        <div>
          <div className="eyebrow">PREVIEW</div>
          <h2>{item?.file.name ?? 'Your edit'}</h2>
        </div>
        <span className="preview-duration" role="status">
          {timelineDuration === null
            ? 'Waiting for clip details'
            : `Estimated ${formatDuration(timelineDuration)}`}
        </span>
      </div>
      <div className="preview-frame">
        {item ? (
          <>
            {outgoing && (
              <PreviewMediaLayer
                key={outgoing.id}
                item={outgoing}
                style={outgoingStyle}
                audioVolume={1 - playback.transitionProgress}
                filter={filtersByItemId[outgoing.id] ?? 'none'}
                isOutgoing
                isPlaying={playback.isPlaying}
                registerVideoElement={playback.registerVideoElement}
                onVideoLoaded={playback.handleVideoLoaded}
                onVideoTimeUpdate={playback.handleVideoTimeUpdate}
                onVideoError={onPrepareVideoPreview}
                onPlaybackError={playback.handleVideoError}
                onRetryVideoPreview={onPrepareVideoPreview}
              />
            )}
            <PreviewMediaLayer
              key={item.id}
              item={item}
              style={outgoing ? currentStyle : { opacity: 1, zIndex: 2 }}
              audioVolume={outgoing ? playback.transitionProgress : 1}
              filter={filtersByItemId[item.id] ?? 'none'}
              isOutgoing={false}
              isPlaying={playback.isPlaying}
              registerVideoElement={playback.registerVideoElement}
              onVideoLoaded={playback.handleVideoLoaded}
              onVideoTimeUpdate={playback.handleVideoTimeUpdate}
              onVideoError={onPrepareVideoPreview}
              onPlaybackError={playback.handleVideoError}
              onRetryVideoPreview={onPrepareVideoPreview}
            />
          </>
        ) : (
          <p className="preview-empty">Choose photos and videos to preview your edit.</p>
        )}
      </div>
      <div className="preview-controls">
        <div className="preview-buttons">
          <button
            className="preview-step"
            type="button"
            aria-label="Previous clip"
            disabled={playback.currentIndex <= 0}
            onClick={() => playback.stepSelection(-1)}
          >
            ‹
          </button>
          <button
            className="preview-play"
            type="button"
            aria-label={playback.isPlaying ? 'Pause edit' : 'Play edit'}
            disabled={!item}
            onClick={playback.togglePlayback}
          >
            <Icon name={playback.isPlaying ? 'pause' : 'play'} />
            {playback.isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            className="preview-step"
            type="button"
            aria-label="Next clip"
            disabled={playback.currentIndex < 0 || playback.currentIndex >= items.length - 1}
            onClick={() => playback.stepSelection(1)}
          >
            ›
          </button>
        </div>
        <span className="preview-time">
          {formatDuration(playback.elapsed)} / {duration === null ? '--' : formatDuration(duration)}
        </span>
      </div>
      {item && duration !== null && (
        <input
          className="preview-scrubber"
          type="range"
          min={0}
          max={duration}
          step={0.01}
          value={Math.min(playback.elapsed, duration)}
          aria-label={`Preview position for ${item.file.name}`}
          onChange={(event) => playback.seek(event.currentTarget.valueAsNumber)}
        />
      )}
      {playback.playbackError && (
        <p className="preview-error" role="alert">
          {playback.playbackError}
        </p>
      )}
    </section>
  )
}
