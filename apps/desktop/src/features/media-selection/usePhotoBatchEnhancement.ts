import { useCallback, useEffect, useRef, useState } from 'react'
import type { MediaItem } from './timeline'
import { downloadPhotoArchive, type PhotoArchiveEntry } from './photoArchive'
import { enhancePhotoFile, suggestPhotoAdjustments, type PhotoOutputFormat } from './photoEnhancer'
import type { PhotoAdjustments } from './mediaEffects'

type CompletedPhoto = {
  id: number
  sourceName: string
}

type FailedPhoto = {
  id: number
  sourceName: string
  message: string
}

type BatchStatus = 'idle' | 'processing' | 'complete' | 'cancelled'

export function usePhotoBatchEnhancement(
  items: MediaItem[],
  adjustmentsById: Record<number, PhotoAdjustments>,
  onApplyAdjustments: (id: number, adjustments: PhotoAdjustments) => void,
) {
  const [format, setFormat] = useState<PhotoOutputFormat>('preserve')
  const [completedPhotos, setCompletedPhotos] = useState<CompletedPhoto[]>([])
  const [failures, setFailures] = useState<FailedPhoto[]>([])
  const [status, setStatus] = useState<BatchStatus>('idle')
  const [completed, setCompleted] = useState(0)
  const [isExporting, setIsExporting] = useState(false)
  const [exportCompleted, setExportCompleted] = useState(0)
  const [exportError, setExportError] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const exportControllerRef = useRef<AbortController | null>(null)
  const previousIdsRef = useRef(new Set<number>())
  const sourceIds = items
    .map(({ id }) => id)
    .sort((left, right) => left - right)
    .join(',')

  useEffect(() => {
    controllerRef.current?.abort()
    const activeIds = new Set(sourceIds ? sourceIds.split(',').map(Number) : [])
    const hasNewItems = [...activeIds].some((id) => !previousIdsRef.current.has(id))
    previousIdsRef.current = activeIds
    if (hasNewItems) {
      setCompletedPhotos([])
      setFailures([])
    } else {
      setCompletedPhotos((current) => current.filter(({ id }) => activeIds.has(id)))
      setFailures((current) => current.filter(({ id }) => activeIds.has(id)))
    }
    setStatus('idle')
    setCompleted(0)
    setExportError(null)
  }, [sourceIds])

  useEffect(
    () => () => {
      controllerRef.current?.abort()
      exportControllerRef.current?.abort()
    },
    [],
  )

  const processPhotos = useCallback(
    async (targets: MediaItem[], reset: boolean) => {
      if (targets.length === 0 || status === 'processing') return

      const successes = reset ? [] : [...completedPhotos]
      const errors = reset ? [] : [...failures]
      if (reset) {
        setCompletedPhotos([])
        setFailures([])
      }
      setCompleted(0)
      setExportError(null)
      setStatus('processing')
      const controller = new AbortController()
      controllerRef.current = controller

      for (const [index, item] of targets.entries()) {
        if (controller.signal.aborted) break
        try {
          const adjustments = await suggestPhotoAdjustments(item.file, controller.signal)
          if (controller.signal.aborted) break
          onApplyAdjustments(item.id, adjustments)
          const result = { id: item.id, sourceName: item.file.name }
          const successIndex = successes.findIndex(({ id }) => id === item.id)
          if (successIndex < 0) successes.push(result)
          else successes[successIndex] = result
          setCompletedPhotos([...successes])
          const errorIndex = errors.findIndex(({ id }) => id === item.id)
          if (errorIndex >= 0) errors.splice(errorIndex, 1)
          setFailures([...errors])
        } catch (error) {
          if (controller.signal.aborted) break
          const failure = {
            id: item.id,
            sourceName: item.file.name,
            message: error instanceof Error ? error.message : 'Could not enhance this photo.',
          }
          const failureIndex = errors.findIndex(({ id }) => id === item.id)
          if (failureIndex < 0) errors.push(failure)
          else errors[failureIndex] = failure
          setFailures([...errors])
        }
        setCompleted(index + 1)
      }

      setStatus(controller.signal.aborted ? 'cancelled' : 'complete')
      if (controllerRef.current === controller) controllerRef.current = null
    },
    [completedPhotos, failures, onApplyAdjustments, status],
  )

  const enhanceAll = useCallback(() => processPhotos(items, true), [items, processPhotos])

  const retryPhoto = useCallback(
    (id: number) => {
      const failedItem = items.find((item) => item.id === id)
      if (failedItem) void processPhotos([failedItem], false)
    },
    [items, processPhotos],
  )

  const cancel = useCallback(() => controllerRef.current?.abort(), [])
  const cancelExport = useCallback(() => exportControllerRef.current?.abort(), [])

  const exportAll = useCallback(async () => {
    if (completedPhotos.length === 0 || isExporting) return

    const controller = new AbortController()
    exportControllerRef.current = controller
    setIsExporting(true)
    setExportCompleted(0)
    setExportError(null)
    const entries: PhotoArchiveEntry[] = []
    const exportFailures: string[] = []

    try {
      for (const [index, photo] of completedPhotos.entries()) {
        if (controller.signal.aborted) break
        const item = items.find(({ id }) => id === photo.id)
        if (!item) continue
        try {
          const blob = await enhancePhotoFile(
            item.file,
            format,
            controller.signal,
            adjustmentsById[item.id],
          )
          if (!controller.signal.aborted) {
            entries.push({ id: item.id, sourceName: item.file.name, blob })
          }
        } catch (error) {
          if (controller.signal.aborted) break
          exportFailures.push(
            `${item.file.name}: ${
              error instanceof Error ? error.message : 'Could not export this photo.'
            }`,
          )
        }
        setExportCompleted(index + 1)
      }

      if (controller.signal.aborted) {
        setExportError('Photo export was cancelled.')
      } else if (entries.length > 0) {
        await downloadPhotoArchive(entries)
        if (exportFailures.length > 0) {
          setExportError(`Some photos could not be exported: ${exportFailures.join(' ')}`)
        }
      } else {
        setExportError(
          'No enhanced photos could be exported. Retry the failed photos and try again.',
        )
      }
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not create the photo archive.')
    } finally {
      exportControllerRef.current = null
      setIsExporting(false)
    }
  }, [adjustmentsById, completedPhotos, format, isExporting, items])

  return {
    format,
    setFormat,
    completedPhotos,
    failures,
    status,
    completed,
    isExporting,
    exportCompleted,
    exportError,
    enhanceAll,
    retryPhoto,
    cancel,
    cancelExport,
    exportAll,
  }
}
