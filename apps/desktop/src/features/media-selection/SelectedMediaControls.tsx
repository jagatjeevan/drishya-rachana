import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/Icon'
import { PhotoBatchEnhancement } from './PhotoBatchEnhancement'
import { VIDEO_FILTERS, type PhotoAdjustments, type VideoFilter } from './mediaEffects'
import { PhotoDurationControl } from './PhotoDurationControl'
import type { MediaItem } from './timeline'
import { suggestPhotoAdjustments } from './photoEnhancer'
import { VideoTrimControls } from './VideoTrimControls'

type AdjustmentKey = keyof PhotoAdjustments

const adjustmentControls: Array<{
  key: AdjustmentKey
  label: string
  min: number
  max: number
}> = [
  { key: 'brightness', label: 'Brightness', min: 50, max: 150 },
  { key: 'contrast', label: 'Contrast', min: 50, max: 150 },
  { key: 'saturation', label: 'Saturation', min: 0, max: 200 },
  { key: 'warmth', label: 'Warmth', min: -100, max: 100 },
]

type SelectedMediaControlsProps = {
  selectedItem: MediaItem | null
  photos: MediaItem[]
  photoAdjustments: PhotoAdjustments
  adjustmentsById: Record<number, PhotoAdjustments>
  videoFilter: VideoFilter
  onPhotoAdjustmentsChange: (id: number, adjustments: PhotoAdjustments) => void
  onVideoFilterChange: (id: number, filter: VideoFilter) => void
  onPhotoDurationChange: (id: number, duration: number) => void
  onTrimStart: (id: number, value: number) => void
  onTrimEnd: (id: number, value: number) => void
}

export function SelectedMediaControls({
  selectedItem,
  photos,
  photoAdjustments,
  adjustmentsById,
  videoFilter,
  onPhotoAdjustmentsChange,
  onVideoFilterChange,
  onPhotoDurationChange,
  onTrimStart,
  onTrimEnd,
}: SelectedMediaControlsProps) {
  const [isAutoEnhancing, setIsAutoEnhancing] = useState(false)
  const [autoEnhanceError, setAutoEnhanceError] = useState('')
  const autoEnhanceController = useRef<AbortController | null>(null)

  useEffect(() => {
    autoEnhanceController.current?.abort()
    setIsAutoEnhancing(false)
    setAutoEnhanceError('')
    return () => autoEnhanceController.current?.abort()
  }, [selectedItem?.id])

  async function autoEnhancePhoto() {
    if (!selectedItem || selectedItem.kind !== 'photo' || isAutoEnhancing) return

    const controller = new AbortController()
    autoEnhanceController.current = controller
    setIsAutoEnhancing(true)
    setAutoEnhanceError('')
    try {
      const adjustments = await suggestPhotoAdjustments(selectedItem.file, controller.signal)
      if (!controller.signal.aborted) onPhotoAdjustmentsChange(selectedItem.id, adjustments)
    } catch (error) {
      if (!controller.signal.aborted) {
        setAutoEnhanceError(
          error instanceof Error ? error.message : 'Could not auto-enhance this photo.',
        )
      }
    } finally {
      if (autoEnhanceController.current === controller) {
        autoEnhanceController.current = null
        setIsAutoEnhancing(false)
      }
    }
  }

  if (!selectedItem) {
    return (
      <aside className="adjustments-panel" aria-label="Clip adjustments">
        <div className="adjustments-empty">
          <Icon name="sliders" size={22} />
          <p>Select a clip on the timeline to edit it.</p>
        </div>
      </aside>
    )
  }

  return (
    <aside className="adjustments-panel" aria-label="Clip adjustments">
      <header className="adjustments-heading">
        <Icon name={selectedItem.kind === 'photo' ? 'photo' : 'video'} size={18} />
        <div>
          <h2 title={selectedItem.file.name}>{selectedItem.file.name}</h2>
          <span>{selectedItem.kind === 'photo' ? 'Photo' : 'Video'} adjustments</span>
        </div>
      </header>

      {selectedItem.kind === 'photo' ? (
        <section className="adjustment-group" aria-labelledby="photo-adjustments-heading">
          <div className="adjustment-group-heading" id="photo-adjustments-heading">
            <Icon name="sun" />
            <span>Light & color</span>
          </div>
          <button
            className="auto-enhance-button"
            type="button"
            onClick={() => void autoEnhancePhoto()}
            disabled={isAutoEnhancing}
          >
            <Icon name="sparkles" />
            {isAutoEnhancing ? 'Enhancing…' : 'Auto-enhance'}
          </button>
          {adjustmentControls.map(({ key, label, min, max }) => (
            <label className="adjustment-slider" key={key}>
              <span>
                {label}
                <output>
                  {photoAdjustments[key]}
                  {key === 'warmth' ? '' : '%'}
                </output>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                value={photoAdjustments[key]}
                aria-label={`${label} for ${selectedItem.file.name}`}
                onChange={(event) =>
                  onPhotoAdjustmentsChange(selectedItem.id, {
                    ...photoAdjustments,
                    [key]: event.currentTarget.valueAsNumber,
                  })
                }
              />
            </label>
          ))}
          {autoEnhanceError && (
            <p className="selection-error" role="alert">
              {autoEnhanceError}
            </p>
          )}
          <PhotoDurationControl item={selectedItem} onChange={onPhotoDurationChange} />
          {photos.length > 0 && (
            <details className="batch-photo-disclosure">
              <summary>
                <Icon name="layers" />
                Batch enhance photos
                <span>{photos.length}</span>
              </summary>
              <PhotoBatchEnhancement
                items={photos}
                adjustmentsById={adjustmentsById}
                onApplyAdjustments={onPhotoAdjustmentsChange}
                compact
              />
            </details>
          )}
        </section>
      ) : (
        <section className="adjustment-group" aria-labelledby="video-filters-heading">
          <div className="adjustment-group-heading" id="video-filters-heading">
            <Icon name="sliders" />
            <span>Video filters</span>
          </div>
          <div className="video-filter-grid" role="group" aria-label="Video filters">
            {VIDEO_FILTERS.map((filter) => (
              <button
                className={`video-filter${filter.id === videoFilter ? ' is-selected' : ''}`}
                key={filter.id}
                type="button"
                aria-label={`${filter.label} filter`}
                aria-pressed={filter.id === videoFilter}
                onClick={() => onVideoFilterChange(selectedItem.id, filter.id)}
              >
                <span className="video-filter-swatch" style={{ filter: filter.cssFilter }}>
                  <Icon name="video" size={20} />
                </span>
                {filter.label}
              </button>
            ))}
          </div>
          <VideoTrimControls item={selectedItem} onTrimStart={onTrimStart} onTrimEnd={onTrimEnd} />
        </section>
      )}
    </aside>
  )
}
