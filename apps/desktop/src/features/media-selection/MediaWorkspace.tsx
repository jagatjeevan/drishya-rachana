import { useEffect, useMemo, useRef, useState } from 'react'
import { WorkspaceHeader } from '../../components/WorkspaceHeader'
import { EditPreview } from './EditPreview'
import { MediaSelection } from './MediaSelection'
import { DEFAULT_PHOTO_ADJUSTMENTS, getPhotoCssFilter, getVideoCssFilter } from './mediaEffects'
import type { PhotoAdjustments, VideoFilter } from './mediaEffects'
import { SelectedMediaControls } from './SelectedMediaControls'
import { useEditPlayback } from './useEditPlayback'
import { useMediaSelection } from './useMediaSelection'
import type { MediaItem } from './timeline'

export function MediaWorkspace() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [photoAdjustmentsById, setPhotoAdjustmentsById] = useState<
    Record<number, PhotoAdjustments>
  >({})
  const [videoFiltersById, setVideoFiltersById] = useState<Record<number, VideoFilter>>({})
  const {
    mediaItems,
    selectionError,
    handleMediaSelection,
    moveMediaItem,
    removeMediaItem,
    setVideoDuration,
    setVideoDurationError,
    updateTrimStart,
    updateTrimEnd,
    updatePhotoDuration,
    setTransitionBefore,
    timelineDuration,
    prepareVideoPreview,
  } = useMediaSelection()
  const playback = useEditPlayback(mediaItems, selectedItemId, setSelectedItemId)
  const { selectItem } = playback
  const selectedItem = mediaItems.find(({ id }) => id === selectedItemId) ?? null
  const photos = useMemo(() => mediaItems.filter(({ kind }) => kind === 'photo'), [mediaItems])
  const photoAdjustments = selectedItem
    ? (photoAdjustmentsById[selectedItem.id] ?? DEFAULT_PHOTO_ADJUSTMENTS)
    : DEFAULT_PHOTO_ADJUSTMENTS
  const videoFilter =
    selectedItem?.kind === 'video' ? (videoFiltersById[selectedItem.id] ?? 'original') : 'original'

  const filtersByItemId = useMemo(() => {
    const filters: Record<number, string> = {}
    for (const item of mediaItems) {
      filters[item.id] =
        item.kind === 'photo'
          ? getPhotoCssFilter(photoAdjustmentsById[item.id] ?? DEFAULT_PHOTO_ADJUSTMENTS)
          : getVideoCssFilter(videoFiltersById[item.id] ?? 'original')
    }
    return filters
  }, [mediaItems, photoAdjustmentsById, videoFiltersById])
  const adjustedPhotoIds = useMemo(
    () => new Set(Object.keys(photoAdjustmentsById).map(Number)),
    [photoAdjustmentsById],
  )

  function updatePhotoAdjustments(id: number, adjustments: PhotoAdjustments) {
    setPhotoAdjustmentsById((current) => ({ ...current, [id]: adjustments }))
  }

  function updateVideoFilter(id: number, filter: VideoFilter) {
    setVideoFiltersById((current) => ({ ...current, [id]: filter }))
  }

  function removeItem(item: MediaItem) {
    removeMediaItem(item)
    setPhotoAdjustmentsById((current) => {
      const next = { ...current }
      delete next[item.id]
      return next
    })
    setVideoFiltersById((current) => {
      const next = { ...current }
      delete next[item.id]
      return next
    })
  }

  useEffect(() => {
    const firstItem = mediaItems[0]
    if (!firstItem) {
      if (selectedItemId !== null) selectItem(null)
    } else if (!mediaItems.some(({ id }) => id === selectedItemId)) {
      selectItem(firstItem.id)
    }
  }, [mediaItems, selectItem, selectedItemId])

  return (
    <>
      <WorkspaceHeader onChooseMedia={() => fileInputRef.current?.click()} />
      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="image/*,video/*"
        multiple
        aria-label="Local media files"
        onChange={handleMediaSelection}
      />
      <div className="content">
        <div className="editor-workspace">
          <SelectedMediaControls
            selectedItem={selectedItem}
            photos={photos}
            photoAdjustments={photoAdjustments}
            adjustmentsById={photoAdjustmentsById}
            videoFilter={videoFilter}
            onPhotoAdjustmentsChange={updatePhotoAdjustments}
            onVideoFilterChange={updateVideoFilter}
            onPhotoDurationChange={updatePhotoDuration}
            onTrimStart={updateTrimStart}
            onTrimEnd={updateTrimEnd}
          />
          <EditPreview
            items={mediaItems}
            timelineDuration={timelineDuration}
            playback={playback}
            onPrepareVideoPreview={prepareVideoPreview}
            filtersByItemId={filtersByItemId}
          />
          <MediaSelection
            items={mediaItems}
            error={selectionError}
            filtersByItemId={filtersByItemId}
            adjustedPhotoIds={adjustedPhotoIds}
            onChooseMedia={() => fileInputRef.current?.click()}
            onMove={moveMediaItem}
            onRemove={removeItem}
            onDurationLoaded={setVideoDuration}
            onDurationError={setVideoDurationError}
            onTransitionChange={setTransitionBefore}
            selectedItemId={selectedItemId}
            onSelectItem={playback.selectItem}
          />
        </div>
      </div>
    </>
  )
}
