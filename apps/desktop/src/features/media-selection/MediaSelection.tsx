import { Icon } from '../../components/Icon'
import { SelectedMediaList } from './SelectedMediaList'
import type { MediaItem, TransitionType } from './timeline'

type MediaSelectionProps = {
  items: MediaItem[]
  error: string
  filtersByItemId: Record<number, string>
  adjustedPhotoIds: ReadonlySet<number>
  onChooseMedia: () => void
  onMove: (id: number, direction: -1 | 1) => void
  onRemove: (item: MediaItem) => void
  onDurationLoaded: (id: number, duration: number) => void
  onDurationError: (id: number) => void
  onTransitionChange: (id: number, transition: TransitionType) => void
  selectedItemId: number | null
  onSelectItem: (id: number) => void
}

function EmptyTimeline({ onChooseMedia }: { onChooseMedia: () => void }) {
  return (
    <div className="empty-timeline">
      <Icon name="photo" size={22} />
      <span>Add photos or videos to start your timeline.</span>
      <button
        className="icon-button"
        type="button"
        aria-label="Add media to timeline"
        onClick={onChooseMedia}
      >
        <Icon name="plus" />
        Add media
      </button>
    </div>
  )
}

export function MediaSelection({
  items,
  error,
  filtersByItemId,
  adjustedPhotoIds,
  onChooseMedia,
  onMove,
  onRemove,
  onDurationLoaded,
  onDurationError,
  onTransitionChange,
  selectedItemId,
  onSelectItem,
}: MediaSelectionProps) {
  return (
    <section className="media-section" aria-labelledby="timeline-heading">
      <div className="timeline-section-heading">
        <h2 id="timeline-heading">
          <Icon name="layers" />
          Timeline
        </h2>
        <span aria-live="polite">
          {items.length} {items.length === 1 ? 'clip' : 'clips'}
        </span>
      </div>
      {error && (
        <p className="selection-error" role="alert">
          {error}
        </p>
      )}
      {items.length === 0 ? (
        <EmptyTimeline onChooseMedia={onChooseMedia} />
      ) : (
        <div className="timeline-scroll">
          <SelectedMediaList
            items={items}
            filtersByItemId={filtersByItemId}
            adjustedPhotoIds={adjustedPhotoIds}
            onMove={onMove}
            onRemove={onRemove}
            onDurationLoaded={onDurationLoaded}
            onDurationError={onDurationError}
            onTransitionChange={onTransitionChange}
            selectedItemId={selectedItemId}
            onSelectItem={onSelectItem}
          />
        </div>
      )}
    </section>
  )
}
