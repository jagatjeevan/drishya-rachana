import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  canTransition,
  DEFAULT_PHOTO_DURATION_SECONDS,
  getTimelineDuration,
  normalizeTransitions,
  type MediaItem,
  type MediaKind,
  type TransitionType,
} from './timeline'
import { cleanupVideoPreview, createVideoPreview } from './videoPreview'

const MIN_TRIM_DURATION = 0.01

export function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`

  const units = ['KB', 'MB', 'GB', 'TB']
  let value = size / 1024
  let unitIndex = 0

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unitIndex]}`
}

export function useMediaSelection() {
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([])
  const [selectionError, setSelectionError] = useState('')
  const nextId = useRef(0)
  const activeItemIds = useRef(new Set<number>())
  const previewUrls = useRef(new Map<number, Set<string>>())
  const previewJobs = useRef(new Map<number, AbortController>())
  const convertedPreviewIds = useRef(new Map<number, string>())

  useEffect(
    () => () => {
      previewUrls.current.forEach((urls) => urls.forEach((url) => URL.revokeObjectURL(url)))
      previewJobs.current.forEach((controller) => controller.abort())
      convertedPreviewIds.current.forEach((id) => {
        void cleanupVideoPreview(id).catch((error: unknown) => {
          console.error('Could not clean up a local video preview.', error)
        })
      })
      activeItemIds.current.clear()
    },
    [],
  )

  function createPreviewUrl(id: number, blob: Blob) {
    const url = URL.createObjectURL(blob)
    const urls = previewUrls.current.get(id) ?? new Set<string>()
    urls.add(url)
    previewUrls.current.set(id, urls)
    return url
  }

  function handleMediaSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    const supportedFiles = files.filter(
      (file) => file.size > 0 && (file.type.startsWith('image/') || file.type.startsWith('video/')),
    )
    const newItems = supportedFiles.map((file) => {
      const id = nextId.current++
      activeItemIds.current.add(id)
      const previewUrl = createPreviewUrl(id, file)
      const kind: MediaKind = file.type.startsWith('video/') ? 'video' : 'photo'
      const transitionBefore: TransitionType = 'cut'

      return {
        id,
        file,
        kind,
        previewUrl,
        previewStatus: 'native' as const,
        previewError: null,
        photoDuration: DEFAULT_PHOTO_DURATION_SECONDS,
        duration: null,
        trimStart: 0,
        trimEnd: null,
        durationError: false,
        transitionBefore,
      }
    })

    setMediaItems((currentItems) => normalizeTransitions([...currentItems, ...newItems]))
    setSelectionError(
      supportedFiles.length === files.length
        ? ''
        : 'Some files were skipped. Choose non-empty photo or video files.',
    )
    event.currentTarget.value = ''
  }

  const prepareVideoPreview = useCallback(
    async (id: number) => {
      const item = mediaItems.find((mediaItem) => mediaItem.id === id)
      if (!item || item.kind !== 'video' || previewJobs.current.has(id)) {
        return
      }
      if (item.previewStatus === 'converted') {
        setMediaItems((currentItems) =>
          currentItems.map((mediaItem) =>
            mediaItem.id === id
              ? {
                  ...mediaItem,
                  previewStatus: 'failed',
                  previewError: 'The converted preview could not be played by this WebView.',
                }
              : mediaItem,
          ),
        )
        return
      }

      const previousPreviewId = convertedPreviewIds.current.get(id)
      if (previousPreviewId) {
        convertedPreviewIds.current.delete(id)
        void cleanupVideoPreview(previousPreviewId).catch((error: unknown) => {
          console.error('Could not clean up a previous video preview.', error)
        })
      }

      const controller = new AbortController()
      previewJobs.current.set(id, controller)
      setMediaItems((currentItems) =>
        currentItems.map((mediaItem) =>
          mediaItem.id === id
            ? { ...mediaItem, previewStatus: 'converting', previewError: null }
            : mediaItem,
        ),
      )

      try {
        const converted = await createVideoPreview(item.file, controller.signal)
        if (!activeItemIds.current.has(id)) {
          await cleanupVideoPreview(converted.id)
          return
        }

        convertedPreviewIds.current.set(id, converted.id)
        setMediaItems((currentItems) =>
          currentItems.map((mediaItem) =>
            mediaItem.id === id
              ? {
                  ...mediaItem,
                  previewUrl: converted.previewUrl,
                  previewStatus: 'converted',
                  previewError: null,
                }
              : mediaItem,
          ),
        )
      } catch (error) {
        if (!controller.signal.aborted && activeItemIds.current.has(id)) {
          setMediaItems((currentItems) =>
            currentItems.map((mediaItem) =>
              mediaItem.id === id
                ? {
                    ...mediaItem,
                    previewStatus: 'failed',
                    previewError:
                      error instanceof Error
                        ? error.message
                        : 'Local video preview conversion failed.',
                  }
                : mediaItem,
            ),
          )
        }
      } finally {
        previewJobs.current.delete(id)
      }
    },
    [mediaItems],
  )

  function moveMediaItem(id: number, direction: -1 | 1) {
    setMediaItems((currentItems) => {
      const index = currentItems.findIndex((item) => item.id === id)
      const destination = index + direction

      if (index < 0 || destination < 0 || destination >= currentItems.length) {
        return currentItems
      }

      const reordered = [...currentItems]
      const [item] = reordered.splice(index, 1)

      if (!item) return currentItems

      reordered.splice(destination, 0, item)
      return normalizeTransitions(reordered)
    })
  }

  function removeMediaItem(item: MediaItem) {
    activeItemIds.current.delete(item.id)
    previewJobs.current.get(item.id)?.abort()
    previewJobs.current.delete(item.id)
    previewUrls.current.get(item.id)?.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current.delete(item.id)
    const convertedPreviewId = convertedPreviewIds.current.get(item.id)
    if (convertedPreviewId) {
      convertedPreviewIds.current.delete(item.id)
      void cleanupVideoPreview(convertedPreviewId).catch((error: unknown) => {
        console.error('Could not clean up a local video preview.', error)
      })
    }
    setMediaItems((currentItems) =>
      normalizeTransitions(currentItems.filter(({ id }) => id !== item.id)),
    )
  }

  function setVideoDuration(id: number, duration: number) {
    if (!Number.isFinite(duration) || duration <= 0) {
      setVideoDurationError(id)
      return
    }

    setMediaItems((currentItems) =>
      normalizeTransitions(
        currentItems.map((item) =>
          item.id === id ? { ...item, duration, trimEnd: duration, durationError: false } : item,
        ),
      ),
    )
  }

  function setVideoDurationError(id: number) {
    setMediaItems((currentItems) =>
      normalizeTransitions(
        currentItems.map((item) => (item.id === id ? { ...item, durationError: true } : item)),
      ),
    )
  }

  function updateTrimStart(id: number, value: number) {
    if (!Number.isFinite(value)) return

    setMediaItems((currentItems) =>
      normalizeTransitions(
        currentItems.map((item) => {
          if (item.id !== id || item.duration === null || item.trimEnd === null) return item

          const minimumDuration = Math.min(MIN_TRIM_DURATION, item.duration)
          const latestStart = Math.max(0, item.trimEnd - minimumDuration)
          return { ...item, trimStart: Math.min(Math.max(value, 0), latestStart) }
        }),
      ),
    )
  }

  function updateTrimEnd(id: number, value: number) {
    if (!Number.isFinite(value)) return

    setMediaItems((currentItems) =>
      normalizeTransitions(
        currentItems.map((item) => {
          if (item.id !== id || item.duration === null) return item

          const minimumDuration = Math.min(MIN_TRIM_DURATION, item.duration)
          const earliestEnd = Math.min(item.duration, item.trimStart + minimumDuration)
          return { ...item, trimEnd: Math.max(earliestEnd, Math.min(value, item.duration)) }
        }),
      ),
    )
  }

  function updatePhotoDuration(id: number, value: number) {
    if (!Number.isFinite(value)) return

    setMediaItems((currentItems) =>
      normalizeTransitions(
        currentItems.map((item) =>
          item.id === id && item.kind === 'photo'
            ? { ...item, photoDuration: Math.max(0.5, value) }
            : item,
        ),
      ),
    )
  }

  function setTransitionBefore(id: number, transition: TransitionType) {
    setMediaItems((currentItems) => {
      const index = currentItems.findIndex((item) => item.id === id)
      const previous = currentItems[index - 1]
      const current = currentItems[index]

      if (!current || (transition !== 'cut' && (!previous || !canTransition(previous, current)))) {
        return currentItems
      }

      return currentItems.map((item) =>
        item.id === id ? { ...item, transitionBefore: transition } : item,
      )
    })
  }

  const timelineDuration = getTimelineDuration(mediaItems)

  return {
    mediaItems,
    timelineDuration,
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
    prepareVideoPreview,
  }
}
