import type { MediaItem } from './timeline'

type TimelineStripProps = {
  items: MediaItem[]
  selectedItemId: number | null
  onSelectItem: (id: number) => void
}

export function TimelineStrip({ items, selectedItemId, onSelectItem }: TimelineStripProps) {
  if (items.length === 0) return null

  return (
    <div className="timeline-strip" role="group" aria-label="Edit timeline thumbnails">
      {items.map((item, index) => (
        <button
          className={`timeline-thumbnail${item.id === selectedItemId ? ' is-selected' : ''}`}
          key={item.id}
          type="button"
          aria-label={`Select clip ${index + 1}: ${item.file.name}`}
          aria-pressed={item.id === selectedItemId}
          onClick={() => onSelectItem(item.id)}
        >
          <span className="timeline-thumbnail-image">
            {item.kind === 'video' ? (
              <>
                <video src={item.previewUrl} muted preload="metadata" aria-hidden="true" />
                <span className="timeline-video-mark" aria-hidden="true">
                  ▶
                </span>
              </>
            ) : (
              <img src={item.previewUrl} alt="" />
            )}
          </span>
          <span className="timeline-thumbnail-name">{item.file.name}</span>
        </button>
      ))}
    </div>
  )
}
