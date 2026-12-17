import type { MediaItem } from './timeline'

type PhotoDurationControlProps = {
  item: MediaItem
  onChange: (id: number, duration: number) => void
}

export function PhotoDurationControl({ item, onChange }: PhotoDurationControlProps) {
  return (
    <label className="photo-duration-control">
      Display
      <span className="trim-input-wrap">
        <input
          type="number"
          min={0.5}
          step="0.5"
          value={item.photoDuration}
          aria-label={`Photo duration for ${item.file.name}`}
          onChange={(event) => onChange(item.id, event.currentTarget.valueAsNumber)}
        />
        <span aria-hidden="true">s</span>
      </span>
    </label>
  )
}
