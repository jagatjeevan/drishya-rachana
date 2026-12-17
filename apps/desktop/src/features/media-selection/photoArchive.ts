import { Zip, ZipPassThrough } from 'fflate'

export type PhotoArchiveEntry = {
  id: number
  sourceName: string
  blob: Blob
}

function getExtension(mimeType: string) {
  if (mimeType === 'image/jpeg') return 'jpg'
  if (mimeType === 'image/webp') return 'webp'
  return 'png'
}

export function getEnhancedPhotoName(sourceName: string, id: number, mimeType: string) {
  const safeName = [...sourceName]
    .map((character) => (character.charCodeAt(0) < 32 ? '_' : character))
    .join('')
  const baseName = safeName
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/]/g, '_')
    .replace(/^\.+/, '')
    .trim()
    .slice(0, 100)

  return `${baseName || `photo-${id}`}-${id}.enhanced.${getExtension(mimeType)}`
}

function readBlob(blob: Blob) {
  return new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('Could not read an enhanced photo.'))
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(new Uint8Array(reader.result))
      else reject(new Error('Could not read an enhanced photo as binary data.'))
    }
    reader.readAsArrayBuffer(blob)
  })
}

export async function downloadPhotoArchive(entries: PhotoArchiveEntry[]) {
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let resolveArchive: (() => void) | undefined
  let rejectArchive: ((error: Error) => void) | undefined
  const archiveComplete = new Promise<void>((resolve, reject) => {
    resolveArchive = resolve
    rejectArchive = reject
  })
  const zip = new Zip((error, chunk, final) => {
    if (error) {
      rejectArchive?.(error)
      return
    }
    if (chunk.length > 0) chunks.push(chunk)
    if (final) resolveArchive?.()
  })

  try {
    for (const [index, entry] of entries.entries()) {
      const file = new ZipPassThrough(
        `photos/${String(index + 1).padStart(3, '0')}-${getEnhancedPhotoName(entry.sourceName, entry.id, entry.blob.type)}`,
      )
      zip.add(file)
      file.push(await readBlob(entry.blob), true)
    }
    zip.end()
    await archiveComplete
  } catch (error) {
    zip.terminate()
    throw error
  }

  const archiveBlob = new Blob(chunks, { type: 'application/zip' })
  const url = URL.createObjectURL(archiveBlob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'enhanced-photos.zip'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
