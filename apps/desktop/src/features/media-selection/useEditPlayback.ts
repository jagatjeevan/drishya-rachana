import { useCallback, useEffect, useRef, useState } from 'react'
import {
  canTransition,
  TRANSITION_DURATION_SECONDS,
  getMediaDuration,
  type MediaItem,
} from './timeline'

export type EditPlayback = ReturnType<typeof useEditPlayback>

export function useEditPlayback(
  items: MediaItem[],
  selectedItemId: number | null,
  onSelectItem: (id: number | null) => void,
) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [outgoingItemId, setOutgoingItemId] = useState<number | null>(null)
  const [transitionProgress, setTransitionProgress] = useState(0)
  const [playbackError, setPlaybackError] = useState('')
  const elapsedRef = useRef(0)
  const transitionProgressRef = useRef(0)
  const videoElements = useRef(new Map<number, HTMLVideoElement>())
  const advancedItemId = useRef<number | null>(null)
  const selectedIndex = items.findIndex(({ id }) => id === selectedItemId)
  const currentItem =
    selectedItemId === null ? items[0] : items.find(({ id }) => id === selectedItemId)
  const currentIndex = currentItem ? items.findIndex(({ id }) => id === currentItem.id) : -1
  const currentDuration = currentItem ? getMediaDuration(currentItem) : null
  const outgoingItem = items.find(({ id }) => id === outgoingItemId) ?? null

  const updateElapsed = useCallback((value: number) => {
    elapsedRef.current = value
    setElapsed(value)
  }, [])

  const updateTransitionProgress = useCallback((value: number) => {
    transitionProgressRef.current = value
    setTransitionProgress(value)
  }, [])

  const registerVideoElement = useCallback((id: number, element: HTMLVideoElement | null) => {
    if (element) {
      videoElements.current.set(id, element)
    } else {
      videoElements.current.delete(id)
    }
  }, [])

  const advancePlayback = useCallback(() => {
    const item = items[currentIndex]
    if (!item || advancedItemId.current === item.id) return

    advancedItemId.current = item.id
    const nextItem = items[currentIndex + 1]

    if (!nextItem) {
      setIsPlaying(false)
      updateElapsed(getMediaDuration(item) ?? 0)
      return
    }

    const shouldTransition = nextItem.transitionBefore !== 'cut' && canTransition(item, nextItem)
    setOutgoingItemId(shouldTransition ? item.id : null)
    updateTransitionProgress(0)
    updateElapsed(0)
    setPlaybackError('')
    onSelectItem(nextItem.id)
  }, [currentIndex, items, onSelectItem, updateElapsed, updateTransitionProgress])

  const selectItem = useCallback(
    (id: number | null) => {
      if (id !== null && !items.some((item) => item.id === id)) return

      advancedItemId.current = null
      setIsPlaying(false)
      setOutgoingItemId(null)
      updateTransitionProgress(0)
      updateElapsed(0)
      setPlaybackError('')
      onSelectItem(id)
    },
    [items, onSelectItem, updateElapsed, updateTransitionProgress],
  )

  useEffect(() => {
    advancedItemId.current = null
    updateElapsed(0)
  }, [selectedItemId, updateElapsed])

  useEffect(() => {
    if (!isPlaying || !currentItem || currentItem.kind !== 'photo') return

    const nextItem = items[currentIndex + 1]
    const shouldTransition =
      nextItem && nextItem.transitionBefore !== 'cut' && canTransition(currentItem, nextItem)
    const advanceAt =
      currentItem.photoDuration - (shouldTransition ? TRANSITION_DURATION_SECONDS : 0)
    const timer = window.setInterval(() => {
      const nextElapsed = Math.min(currentItem.photoDuration, elapsedRef.current + 0.1)
      updateElapsed(nextElapsed)
      if (nextElapsed >= advanceAt) advancePlayback()
    }, 100)

    return () => window.clearInterval(timer)
  }, [advancePlayback, currentIndex, currentItem, isPlaying, items, updateElapsed])

  useEffect(() => {
    if (!isPlaying || outgoingItemId === null) return

    const startTime =
      performance.now() - transitionProgressRef.current * TRANSITION_DURATION_SECONDS * 1000
    const timer = window.setInterval(() => {
      const progress = Math.min(
        1,
        (performance.now() - startTime) / (TRANSITION_DURATION_SECONDS * 1000),
      )
      updateTransitionProgress(progress)

      if (progress === 1) {
        setOutgoingItemId(null)
        updateTransitionProgress(0)
      }
    }, 30)

    return () => window.clearInterval(timer)
  }, [isPlaying, outgoingItemId, updateTransitionProgress])

  const togglePlayback = useCallback(() => {
    if (!currentItem) return
    if (isPlaying) {
      setIsPlaying(false)
      return
    }

    if (currentDuration !== null && elapsedRef.current >= currentDuration) {
      updateElapsed(0)
      const video = videoElements.current.get(currentItem.id)
      if (video && currentItem.kind === 'video') video.currentTime = currentItem.trimStart
    }

    advancedItemId.current = null
    setPlaybackError('')
    setIsPlaying(true)
  }, [currentDuration, currentItem, isPlaying, updateElapsed])

  const seek = useCallback(
    (value: number) => {
      if (!currentItem || currentDuration === null || !Number.isFinite(value)) return

      const position = Math.min(Math.max(value, 0), currentDuration)
      updateElapsed(position)
      const video = videoElements.current.get(currentItem.id)
      if (video && currentItem.kind === 'video') {
        video.currentTime = currentItem.trimStart + position
      }
    },
    [currentDuration, currentItem, updateElapsed],
  )

  const stepSelection = useCallback(
    (direction: -1 | 1) => {
      const nextItem = items[selectedIndex + direction]
      if (nextItem) selectItem(nextItem.id)
    },
    [items, selectItem, selectedIndex],
  )

  const handleVideoLoaded = useCallback(
    (id: number) => {
      const item = items.find(({ id: itemId }) => itemId === id)
      const video = videoElements.current.get(id)
      if (!item || item.kind !== 'video' || !video || item.trimEnd === null) return

      if (video.currentTime < item.trimStart || video.currentTime >= item.trimEnd) {
        video.currentTime = item.trimStart
      }

      if (isPlaying) {
        void video.play().catch(() => {
          setPlaybackError('This clip could not be played in the preview.')
          setIsPlaying(false)
        })
      }
    },
    [isPlaying, items],
  )

  const handleVideoTimeUpdate = useCallback(
    (id: number) => {
      const item = items.find(({ id: itemId }) => itemId === id)
      const video = videoElements.current.get(id)
      if (!item || item.kind !== 'video' || !video || item.trimEnd === null) return

      if (id !== selectedItemId) {
        if (id === outgoingItemId && video.currentTime >= item.trimEnd) video.pause()
        return
      }

      const duration = getMediaDuration(item)
      if (duration === null) return

      const position = Math.min(duration, Math.max(0, video.currentTime - item.trimStart))
      updateElapsed(position)
      const nextItem = items[currentIndex + 1]
      const shouldTransition =
        nextItem && nextItem.transitionBefore !== 'cut' && canTransition(item, nextItem)
      const advanceAt = duration - (shouldTransition ? TRANSITION_DURATION_SECONDS : 0)

      if (isPlaying && position >= advanceAt) advancePlayback()
    },
    [
      advancePlayback,
      currentIndex,
      isPlaying,
      items,
      outgoingItemId,
      selectedItemId,
      updateElapsed,
    ],
  )

  const handleVideoError = useCallback(() => {
    setPlaybackError('This clip could not be played in the preview.')
    setIsPlaying(false)
  }, [])

  return {
    currentItem,
    currentIndex,
    currentDuration,
    outgoingItem,
    isPlaying,
    elapsed,
    transitionProgress,
    playbackError,
    selectItem,
    togglePlayback,
    seek,
    stepSelection,
    registerVideoElement,
    handleVideoLoaded,
    handleVideoTimeUpdate,
    handleVideoError,
  }
}
