import { Icon } from '../../components/Icon'
import { formatFileSize } from './useMediaSelection'
import { TransitionControl } from './TransitionControl'
import { formatDuration, getMediaDuration, type MediaItem, type TransitionType } from './timeline'

type SelectedMediaListProps = {
  items: MediaItem[]
  filtersByItemId: Record<number, string>
  adjustedPhotoIds: ReadonlySet<number>
  onMove: (id: number, direction: -1 | 1) => void
  onRemove: (item: MediaItem) => void
  onDurationLoaded: (id: number, duration: number) => void
  onDurationError: (id: number) => void
  onTransitionChange: (id: number, transition: TransitionType) => void
  selectedItemId: number | null
  onSelectItem: (id: number) => void
}

type ClipProps = Omit<SelectedMediaListProps, 'items'> & {
  item: MediaItem
  previousItem: MediaItem | null
  index: number
  isLast: boolean
  isSelected: boolean
}

function TimelineClip({
  item,
  previousItem,
  index,
  isLast,
  isSelected,
  filtersByItemId,
  adjustedPhotoIds,
  onMove,
  onRemove,
  onDurationLoaded,
  onDurationError,
  onTransitionChange,
  onSelectItem,
}: ClipProps) {
  const duration = getMediaDuration(item)

  return (
    <>
      {previousItem && (
        <li className="transition-node">
          <TransitionControl
            item={item}
            previousItem={previousItem}
            onChange={onTransitionChange}
          />
        </li>
      )}
      <li className={`timeline-clip${isSelected ? ' is-selected' : ''}`} aria-current={isSelected}>
        <button
          className="timeline-clip-select"
          type="button"
          aria-label={`Select clip ${index + 1}: ${item.file.name}`}
          aria-pressed={isSelected}
          onClick={() => onSelectItem(item.id)}
        >
          <span className="timeline-clip-preview" style={{ filter: filtersByItemId[item.id] }}>
            {item.kind === 'video' ? (
              <video
                src={item.previewUrl}
                muted
                preload="metadata"
                aria-hidden="true"
                onLoadedMetadata={(event) =>
                  onDurationLoaded(item.id, event.currentTarget.duration)
                }
                onError={() => onDurationError(item.id)}
              />
            ) : (
              <img src={item.previewUrl} alt="" />
            )}
            <span className="timeline-clip-kind" aria-hidden="true">
              <Icon name={item.kind === 'photo' ? 'photo' : 'video'} size={13} />
            </span>
            {item.kind === 'photo' && adjustedPhotoIds.has(item.id) && (
              <span className="timeline-clip-enhanced" aria-hidden="true" title="Enhanced">
                <Icon name="sparkles" size={13} />
              </span>
            )}
          </span>
          <span className="timeline-clip-meta">
            <span className="timeline-clip-name" title={item.file.name}>
              {item.file.name}
            </span>
            <span className="timeline-clip-duration">
              <Icon name="clock" size={12} />
              {duration === null ? '…' : formatDuration(duration)}
            </span>
          </span>
        </button>
        <div className="timeline-clip-actions">
          <span className="timeline-clip-size">{formatFileSize(item.file.size)}</span>
          <button
            className="icon-button timeline-action"
            type="button"
            aria-label={`Move ${item.file.name} up`}
            disabled={index === 0}
            onClick={() => onMove(item.id, -1)}
          >
            <Icon name="arrow-up" />
          </button>
          <button
            className="icon-button timeline-action"
            type="button"
            aria-label={`Move ${item.file.name} down`}
            disabled={isLast}
            onClick={() => onMove(item.id, 1)}
          >
            <Icon name="arrow-down" />
          </button>
          <button
            className="icon-button timeline-action remove-media"
            type="button"
            aria-label={`Remove ${item.file.name}`}
            onClick={() => onRemove(item)}
          >
            <Icon name="trash" />
          </button>
        </div>
      </li>
    </>
  )
}

export function SelectedMediaList(props: SelectedMediaListProps) {
  const { items, selectedItemId } = props

  return (
    <ol className="media-list" aria-label="Selected media in edit order">
      {items.map((item, index) => (
        <TimelineClip
          key={item.id}
          {...props}
          item={item}
          previousItem={items[index - 1] ?? null}
          index={index}
          isLast={index === items.length - 1}
          isSelected={selectedItemId === item.id}
        />
      ))}
    </ol>
  )
}
