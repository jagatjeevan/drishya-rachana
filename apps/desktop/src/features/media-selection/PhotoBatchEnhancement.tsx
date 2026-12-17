import { useMemo } from 'react'
import { Icon } from '../../components/Icon'
import type { PhotoAdjustments } from './mediaEffects'
import type { MediaItem } from './timeline'
import { usePhotoBatchEnhancement } from './usePhotoBatchEnhancement'
import type { PhotoOutputFormat } from './photoEnhancer'

type PhotoBatchEnhancementProps = {
  items: MediaItem[]
  adjustmentsById: Record<number, PhotoAdjustments>
  onApplyAdjustments: (id: number, adjustments: PhotoAdjustments) => void
  compact?: boolean
}

type PhotoOutputFormatControlProps = {
  format: PhotoOutputFormat
  disabled: boolean
  onChange: (format: PhotoOutputFormat) => void
  compact?: boolean
}

function PhotoOutputFormatControl({
  format,
  disabled,
  onChange,
  compact = false,
}: PhotoOutputFormatControlProps) {
  return (
    <label className={`photo-output-format${compact ? ' is-compact' : ''}`}>
      {compact ? 'Format' : 'Output format'}
      <select
        value={format}
        onChange={(event) => {
          const { value } = event.currentTarget
          if (value === 'preserve' || value === 'image/jpeg' || value === 'image/png') {
            onChange(value)
          }
        }}
        disabled={disabled}
      >
        <option value="preserve">Preserve supported (PNG otherwise)</option>
        <option value="image/jpeg">JPEG</option>
        <option value="image/png">PNG</option>
      </select>
    </label>
  )
}

export function PhotoBatchEnhancement({
  items,
  adjustmentsById,
  onApplyAdjustments,
  compact = false,
}: PhotoBatchEnhancementProps) {
  const photos = useMemo(() => items.filter(({ kind }) => kind === 'photo'), [items])
  const batch = usePhotoBatchEnhancement(photos, adjustmentsById, onApplyAdjustments)

  if (photos.length === 0) return null

  const isProcessing = batch.status === 'processing'
  const statusText =
    batch.status === 'complete'
      ? `${batch.completedPhotos.length} of ${photos.length} photos enhanced in the timeline.`
      : batch.status === 'cancelled'
        ? `Enhancement stopped. ${batch.completedPhotos.length} photos updated.`
        : isProcessing
          ? `Updated ${batch.completed} of ${photos.length} photo previews.`
          : ''

  return (
    <section
      className={`photo-batch${compact ? ' photo-batch-compact' : ''}`}
      aria-labelledby={compact ? undefined : 'photo-batch-heading'}
      aria-label={compact ? 'Batch photo enhancement' : undefined}
    >
      {!compact && (
        <div className="photo-batch-heading">
          <div>
            <span className="eyebrow">STANDALONE PHOTO WORKFLOW</span>
            <h2 id="photo-batch-heading">Enhance photos together</h2>
            <p>Enhance all {photos.length} imported photos locally. Originals stay unchanged.</p>
          </div>
          <PhotoOutputFormatControl
            format={batch.format}
            disabled={isProcessing}
            onChange={batch.setFormat}
          />
        </div>
      )}

      <div className="photo-batch-actions">
        {compact && (
          <PhotoOutputFormatControl
            format={batch.format}
            disabled={isProcessing}
            onChange={batch.setFormat}
            compact
          />
        )}
        <button
          className="primary-button"
          type="button"
          aria-label={`Enhance all photos (${photos.length})`}
          onClick={() => void batch.enhanceAll()}
          disabled={isProcessing}
        >
          <Icon name="sparkles" />
          {isProcessing ? 'Enhancing…' : `Enhance all (${photos.length})`}
        </button>
        {isProcessing && (
          <button className="photo-batch-secondary" type="button" onClick={batch.cancel}>
            Stop
          </button>
        )}
        {batch.completedPhotos.length > 0 && (
          <button
            className="photo-batch-secondary"
            type="button"
            aria-label="Download all enhanced photos"
            onClick={() => void batch.exportAll()}
            disabled={batch.isExporting}
          >
            <Icon name="download" />
            {batch.isExporting ? 'Preparing…' : 'Download all'}
          </button>
        )}
        {batch.isExporting && (
          <button className="photo-batch-secondary" type="button" onClick={batch.cancelExport}>
            Stop export
          </button>
        )}
      </div>

      {isProcessing && (
        <progress
          className="photo-batch-progress"
          value={batch.completed}
          max={photos.length}
          aria-label="Photo enhancement progress"
        />
      )}
      {batch.isExporting && (
        <progress
          className="photo-batch-progress"
          value={batch.exportCompleted}
          max={batch.completedPhotos.length}
          aria-label="Photo export progress"
        />
      )}
      {statusText && (
        <p className="photo-batch-status" aria-live="polite">
          {statusText}
        </p>
      )}
      {batch.exportError && (
        <p className="selection-error" role="alert">
          {batch.exportError}
        </p>
      )}
      {batch.failures.length > 0 && (
        <ul className="photo-batch-failures" aria-label="Photos that could not be enhanced">
          {batch.failures.map((failure) => (
            <li key={failure.id}>
              <span>
                <strong>{failure.sourceName}</strong>: {failure.message}
              </span>
              <button
                className="icon-button"
                type="button"
                aria-label={`Retry enhancement for ${failure.sourceName}`}
                disabled={isProcessing}
                onClick={() => batch.retryPhoto(failure.id)}
              >
                <Icon name="sparkles" />
                Retry
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
