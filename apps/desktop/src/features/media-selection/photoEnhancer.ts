import type { PhotoAdjustments } from './mediaEffects'

export type PhotoOutputFormat = 'preserve' | 'image/jpeg' | 'image/png'

const MAX_PHOTO_PIXELS = 80_000_000
const PRESERVABLE_FORMATS = ['image/jpeg', 'image/png', 'image/webp']

function getOutputMimeType(file: File, format: PhotoOutputFormat) {
  if (format !== 'preserve') return format
  return PRESERVABLE_FORMATS.includes(file.type) ? file.type : 'image/png'
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) {
    const error = new Error('Enhancement was cancelled.')
    error.name = 'AbortError'
    throw error
  }
}

function calculateBrightness(bitmap: ImageBitmap) {
  const sample = document.createElement('canvas')
  sample.width = 64
  sample.height = 64
  const context = sample.getContext('2d')
  if (!context) throw new Error('Could not prepare this photo for enhancement.')

  context.drawImage(bitmap, 0, 0, sample.width, sample.height)
  const pixels = context.getImageData(0, 0, sample.width, sample.height).data
  let luminance = 0

  for (let index = 0; index < pixels.length; index += 4) {
    luminance +=
      (0.2126 * (pixels[index] ?? 0) +
        0.7152 * (pixels[index + 1] ?? 0) +
        0.0722 * (pixels[index + 2] ?? 0)) /
      255
  }

  const average = luminance / (pixels.length / 4)
  return Math.min(1.08, Math.max(0.94, 1.03 + (0.5 - average) * 0.12))
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('The browser could not export this enhanced photo.'))
      } else if (blob.type !== mimeType) {
        reject(new Error(`This browser cannot export ${mimeType}. Choose JPEG or PNG instead.`))
      } else {
        resolve(blob)
      }
    }, mimeType)
  })
}

export async function enhancePhotoFile(
  file: File,
  format: PhotoOutputFormat,
  signal: AbortSignal,
  adjustments?: PhotoAdjustments,
) {
  throwIfAborted(signal)

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This browser could not decode the photo. The original file is unchanged.')
  }

  try {
    throwIfAborted(signal)
    if (bitmap.width * bitmap.height > MAX_PHOTO_PIXELS) {
      throw new Error('This photo is too large to enhance safely in the browser.')
    }

    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not prepare this photo for enhancement.')

    const mimeType = getOutputMimeType(file, format)
    if (mimeType === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    const brightness = (adjustments?.brightness ?? calculateBrightness(bitmap) * 100) / 100
    const contrast = (adjustments?.contrast ?? 106) / 100
    const saturation = (adjustments?.saturation ?? 108) / 100
    const warmthValue = adjustments?.warmth ?? 0
    const warmth = Math.max(0, warmthValue) / 250
    const coolTone = Math.min(0, warmthValue) * -0.12
    context.filter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturation}) sepia(${warmth}) hue-rotate(${coolTone}deg)`
    context.drawImage(bitmap, 0, 0)
    throwIfAborted(signal)

    return await canvasToBlob(canvas, mimeType)
  } finally {
    bitmap.close()
  }
}

export async function suggestPhotoAdjustments(file: File, signal: AbortSignal) {
  throwIfAborted(signal)

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This browser could not decode the photo. The original file is unchanged.')
  }

  try {
    throwIfAborted(signal)
    if (bitmap.width * bitmap.height > MAX_PHOTO_PIXELS) {
      throw new Error('This photo is too large to analyze safely in the browser.')
    }

    return {
      brightness: Math.round(calculateBrightness(bitmap) * 100),
      contrast: 106,
      saturation: 108,
      warmth: 4,
    }
  } finally {
    bitmap.close()
  }
}
