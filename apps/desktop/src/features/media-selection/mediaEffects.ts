export type PhotoAdjustments = {
  brightness: number
  contrast: number
  saturation: number
  warmth: number
}

export type VideoFilter = 'original' | 'cinematic' | 'warm' | 'vivid' | 'mono'

export const DEFAULT_PHOTO_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
}

export const PHOTO_AUTO_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 106,
  contrast: 106,
  saturation: 108,
  warmth: 4,
}

export const VIDEO_FILTERS: Array<{ id: VideoFilter; label: string; cssFilter: string }> = [
  { id: 'original', label: 'Original', cssFilter: 'none' },
  {
    id: 'cinematic',
    label: 'Cinematic',
    cssFilter: 'contrast(1.12) saturate(0.82) brightness(0.96)',
  },
  { id: 'warm', label: 'Warm', cssFilter: 'sepia(0.2) saturate(1.16)' },
  { id: 'vivid', label: 'Vivid', cssFilter: 'saturate(1.45) contrast(1.08)' },
  { id: 'mono', label: 'Mono', cssFilter: 'grayscale(1) contrast(1.06)' },
]

export function getPhotoCssFilter(adjustments: PhotoAdjustments) {
  const warmTone = Math.max(0, adjustments.warmth) / 250
  const coolTone = Math.min(0, adjustments.warmth) * -0.12

  return `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%) sepia(${warmTone}) hue-rotate(${coolTone}deg)`
}

export function getVideoCssFilter(filter: VideoFilter) {
  return VIDEO_FILTERS.find((option) => option.id === filter)?.cssFilter ?? 'none'
}
