import type { MediaItem } from './timeline'

type VideoTrimControlsProps = {
  item: MediaItem
  onTrimStart: (id: number, value: number) => void
  onTrimEnd: (id: number, value: number) => void
}

function formatSeconds(seconds: number) {
  return `${seconds.toFixed(2)} s`
}

export function VideoTrimControls({ item, onTrimStart, onTrimEnd }: VideoTrimControlsProps) {
  if (item.durationError) {
    return (
      <p className="trim-status" role="status">
        Could not read this clip's duration.
      </p>
    )
  }

  if (item.duration === null || item.trimEnd === null) {
    return (
      <p className="trim-status" role="status">
        Reading clip duration…
      </p>
    )
  }

  const minimumDuration = Math.min(0.01, item.duration)

  return (
    <div className="video-trim-controls" aria-label={`Trim ${item.file.name}`}>
      <label>
        Start
        <span className="trim-input-wrap">
          <input
            type="number"
            min={0}
            max={Math.max(0, item.trimEnd - minimumDuration)}
            step="0.01"
            value={item.trimStart}
            aria-label={`Trim start for ${item.file.name}`}
            onChange={(event) => onTrimStart(item.id, event.currentTarget.valueAsNumber)}
          />
          <span aria-hidden="true">s</span>
        </span>
      </label>
      <label>
        End
        <span className="trim-input-wrap">
          <input
            type="number"
            min={Math.min(item.duration, item.trimStart + minimumDuration)}
            max={item.duration}
            step="0.01"
            value={item.trimEnd}
            aria-label={`Trim end for ${item.file.name}`}
            onChange={(event) => onTrimEnd(item.id, event.currentTarget.valueAsNumber)}
          />
          <span aria-hidden="true">s</span>
        </span>
      </label>
      <span className="trim-summary">
        Selected {formatSeconds(item.trimEnd - item.trimStart)} of {formatSeconds(item.duration)}
      </span>
    </div>
  )
}
