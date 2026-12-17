import { convertFileSrc, invoke, isTauri } from '@tauri-apps/api/core'

const PREVIEW_CHUNK_SIZE = 512 * 1024
const MAX_PREVIEW_FILE_BYTES = 512 * 1024 * 1024

export type ConvertedVideoPreview = {
  id: string
  previewUrl: string
}

export async function createVideoPreview(
  file: File,
  signal: AbortSignal,
): Promise<ConvertedVideoPreview> {
  if (!isTauri()) {
    throw new Error(
      'This browser cannot convert the clip. Open the desktop app with FFmpeg installed to preview it.',
    )
  }
  if (file.size > MAX_PREVIEW_FILE_BYTES) {
    throw new Error('This clip exceeds the 512 MB local preview conversion limit.')
  }

  const jobId = crypto.randomUUID().replaceAll('-', '')
  let uploadStarted = false
  const cancel = () => {
    void invoke('cancel_video_preview', { jobId }).catch((error: unknown) => {
      console.error('Could not cancel video preview conversion.', error)
    })
  }
  signal.addEventListener('abort', cancel, { once: true })

  try {
    if (signal.aborted) throw new DOMException('Preview conversion cancelled.', 'AbortError')
    await invoke('begin_video_preview', { jobId })
    uploadStarted = true

    for (let offset = 0; offset < file.size; offset += PREVIEW_CHUNK_SIZE) {
      if (signal.aborted) throw new DOMException('Preview conversion cancelled.', 'AbortError')
      const end = Math.min(offset + PREVIEW_CHUNK_SIZE, file.size)
      const chunk = new Uint8Array(await file.slice(offset, end).arrayBuffer())
      await invoke('append_video_preview_chunk', { jobId, chunk: Array.from(chunk) })
    }

    if (signal.aborted) throw new DOMException('Preview conversion cancelled.', 'AbortError')
    const path = await invoke<string>('transcode_video_preview', { jobId })
    return { id: jobId, previewUrl: convertFileSrc(path) }
  } catch (error) {
    if (uploadStarted) {
      try {
        await invoke('cleanup_video_preview', { jobId })
      } catch (cleanupError) {
        console.error('Could not clean up temporary video preview data.', cleanupError)
      }
    }
    if (error instanceof Error) throw error
    throw new Error('Local video preview conversion failed.')
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}

export async function cleanupVideoPreview(id: string) {
  await invoke('cleanup_video_preview', { jobId: id })
}
