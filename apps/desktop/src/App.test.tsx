import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { unzipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { enhancePhotoFile, suggestPhotoAdjustments } from './features/media-selection/photoEnhancer'

vi.mock('./features/media-selection/photoEnhancer', () => ({
  enhancePhotoFile: vi.fn(),
  suggestPhotoAdjustments: vi.fn(),
}))

function readBlobAsBytes(blob: Blob) {
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the test archive'))
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) resolve(new Uint8Array(reader.result))
      else reject(new Error('Could not read the test archive as binary data'))
    }
    reader.readAsArrayBuffer(blob)
  })
}

describe('App', () => {
  beforeEach(() => {
    let nextUrl = 0
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => `blob:local-media-${nextUrl++}`),
      revokeObjectURL: vi.fn(),
    })
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.mocked(enhancePhotoFile).mockReset()
    vi.mocked(suggestPhotoAdjustments).mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('shows the local-first workspace and media selection action', () => {
    render(<App />)

    expect(screen.getByRole('link', { name: 'Drishya Rachana Studio' })).toBeInTheDocument()
    expect(screen.getByText('Local')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add media' })).toBeEnabled()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.queryByText('A thoughtful edit, made locally')).toBeNull()
    fireEvent.click(screen.getByLabelText('Supported media formats'))
    expect(
      screen.getByText(/Photos: JPG\/JPEG, PNG, GIF, WebP, BMP, AVIF, and SVG/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Other videos up to 512 MB need desktop FFmpeg/)).toBeInTheDocument()
    expect(screen.getByText('Add photos or videos to start your timeline.')).toBeInTheDocument()
  })

  it('adds local photos and videos in the selected order and lets the user reorder them', () => {
    render(<App />)
    const photo = new File(['photo'], 'sunset.jpg', { type: 'image/jpeg' })
    const video = new File(['video'], 'clip.mp4', { type: 'video/mp4' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [photo, video] },
    })

    const photoDuration = screen.getByRole('spinbutton', {
      name: 'Photo duration for sunset.jpg',
    })
    expect(photoDuration).toHaveValue(3)
    fireEvent.change(photoDuration, { target: { value: '2' } })
    expect(photoDuration).toHaveValue(2)

    const mediaList = screen.getByRole('list', { name: 'Selected media in edit order' })
    const selectedItems = within(mediaList)
      .getAllByRole('listitem')
      .filter((element) => element.classList.contains('timeline-clip'))
    expect(selectedItems[0]).toHaveTextContent('sunset.jpg')
    expect(selectedItems[1]).toHaveTextContent('clip.mp4')
    expect(screen.getByRole('button', { name: 'Move sunset.jpg up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move clip.mp4 down' })).toBeDisabled()
    const transition = screen.getByRole('combobox', { name: 'Transition into clip.mp4' })
    expect(transition).toHaveValue('cut')
    expect(screen.getByRole('option', { name: 'Crossfade · 0.5 s' })).toBeDisabled()
    expect(screen.getByText('Clip durations are still loading.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Select clip 2: clip.mp4' }))
    const videoPreview = mediaList.querySelector('video')
    if (!videoPreview) throw new Error('Expected a video preview')
    Object.defineProperty(videoPreview, 'duration', { configurable: true, value: 12 })
    fireEvent.loadedMetadata(videoPreview)

    const trimStart = screen.getByRole('spinbutton', { name: 'Trim start for clip.mp4' })
    const trimEnd = screen.getByRole('spinbutton', { name: 'Trim end for clip.mp4' })
    fireEvent.change(trimStart, { target: { value: '2.5' } })
    fireEvent.change(trimEnd, { target: { value: '8.5' } })
    expect(trimStart).toHaveValue(2.5)
    expect(trimEnd).toHaveValue(8.5)
    expect(screen.getByText('Selected 6.00 s of 12.00 s')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Crossfade · 0.5 s' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Fade to black · 0.5 s' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Wipe · 0.5 s' })).toBeEnabled()
    fireEvent.change(transition, { target: { value: 'crossfade' } })
    expect(screen.getByText('Estimated 7.50 s')).toBeInTheDocument()

    fireEvent.change(trimStart, { target: { value: '10' } })
    expect(trimStart).toHaveValue(8.49)
    fireEvent.change(trimEnd, { target: { value: '0' } })
    expect(trimEnd).toHaveValue(8.5)
    expect(transition).toHaveValue('cut')

    fireEvent.click(screen.getByRole('button', { name: 'Move clip.mp4 up' }))
    const reorderedItems = within(mediaList)
      .getAllByRole('listitem')
      .filter((element) => element.classList.contains('timeline-clip'))
    expect(reorderedItems[0]).toHaveTextContent('clip.mp4')
    expect(reorderedItems[1]).toHaveTextContent('sunset.jpg')
    expect(screen.getByRole('combobox', { name: 'Transition into sunset.jpg' })).toHaveValue('cut')

    fireEvent.click(screen.getByRole('button', { name: 'Remove clip.mp4' }))
    expect(
      within(mediaList)
        .getAllByRole('listitem')
        .filter((element) => element.classList.contains('timeline-clip')),
    ).toHaveLength(1)
    expect(within(mediaList).getByText('sunset.jpg')).toBeInTheDocument()
  })

  it('auto-enhances the selected photo and keeps its adjustment controls available', async () => {
    vi.mocked(suggestPhotoAdjustments).mockResolvedValue({
      brightness: 117,
      contrast: 106,
      saturation: 108,
      warmth: 4,
    })
    render(<App />)
    const photo = new File(['image'], 'portrait.jpg', { type: 'image/jpeg' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [photo] },
    })

    const brightness = screen.getByRole('slider', { name: 'Brightness for portrait.jpg' })
    expect(brightness).toHaveValue('100')
    fireEvent.click(screen.getByRole('button', { name: 'Auto-enhance' }))
    await vi.waitFor(() => expect(brightness).toHaveValue('117'))
    expect(screen.getByRole('slider', { name: 'Saturation for portrait.jpg' })).toHaveValue('108')
    expect(screen.getByRole('img', { name: 'Preview portrait.jpg' })).toHaveStyle({
      filter: 'brightness(117%) contrast(106%) saturate(108%) sepia(0.016) hue-rotate(0deg)',
    })
    expect(suggestPhotoAdjustments).toHaveBeenCalledWith(
      photo,
      expect.objectContaining({ aborted: false }),
    )
  })

  it('applies the selected video filter to the preview', () => {
    render(<App />)
    const video = new File(['video'], 'clip.mp4', { type: 'video/mp4' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [video] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Cinematic filter' }))

    expect(screen.getByRole('button', { name: 'Cinematic filter' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByLabelText('Preview clip.mp4')).toHaveStyle({
      filter: 'contrast(1.12) saturate(0.82) brightness(0.96)',
    })
  })

  it('enhances imported photos and downloads successful outputs together in one ZIP', async () => {
    const firstPhoto = new File(['first'], 'sunset.jpg', { type: 'image/jpeg' })
    const secondPhoto = new File(['second'], 'portrait.png', { type: 'image/png' })
    const video = new File(['video'], 'clip.mp4', { type: 'video/mp4' })
    vi.mocked(suggestPhotoAdjustments).mockResolvedValue({
      brightness: 117,
      contrast: 106,
      saturation: 108,
      warmth: 4,
    })
    vi.mocked(enhancePhotoFile).mockImplementation(async (file) => {
      return new Blob(['enhanced'], { type: file.type })
    })
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<App />)

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [firstPhoto, secondPhoto, video] },
    })

    fireEvent.click(screen.getByText('Batch enhance photos'))
    expect(screen.getByRole('button', { name: 'Enhance all photos (2)' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Enhance all photos (2)' }))
    expect(await screen.findByText('2 of 2 photos enhanced in the timeline.')).toBeInTheDocument()
    expect(enhancePhotoFile).not.toHaveBeenCalled()
    expect(
      within(screen.getByRole('region', { name: 'Edit preview' })).getByRole('heading', {
        name: 'sunset.jpg',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Preview sunset.jpg' })).toHaveStyle({
      filter: 'brightness(117%) contrast(106%) saturate(108%) sepia(0.016) hue-rotate(0deg)',
    })
    const timelineClip = screen.getByRole('button', { name: 'Select clip 1: sunset.jpg' })
    expect(timelineClip.firstElementChild).toHaveStyle({
      filter: 'brightness(117%) contrast(106%) saturate(108%) sepia(0.016) hue-rotate(0deg)',
    })
    expect(timelineClip.querySelector('.timeline-clip-enhanced')).not.toBeNull()
    expect(screen.queryByRole('img', { name: /Enhanced preview of/ })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Download all enhanced photos' }))
    await vi.waitFor(() => expect(anchorClick).toHaveBeenCalledTimes(1))
    expect(enhancePhotoFile).toHaveBeenCalledTimes(2)

    const archiveBlob = vi.mocked(URL.createObjectURL).mock.lastCall?.[0]
    expect(archiveBlob).toBeInstanceOf(Blob)
    if (!(archiveBlob instanceof Blob)) throw new Error('Expected the photo ZIP archive')
    const files = unzipSync(await readBlobAsBytes(archiveBlob))
    expect(Object.keys(files)).toHaveLength(2)
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('sunset'),
        expect.stringContaining('portrait'),
      ]),
    )
  })

  it('keeps successful batch results available when one photo enhancement fails', async () => {
    vi.mocked(suggestPhotoAdjustments)
      .mockResolvedValueOnce({
        brightness: 110,
        contrast: 106,
        saturation: 108,
        warmth: 4,
      })
      .mockRejectedValueOnce(new Error('Unsupported image encoding.'))
    render(<App />)

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: {
        files: [
          new File(['first'], 'works.jpg', { type: 'image/jpeg' }),
          new File(['second'], 'fails.heic', { type: 'image/heic' }),
        ],
      },
    })
    fireEvent.click(screen.getByText('Batch enhance photos'))
    fireEvent.click(screen.getByRole('button', { name: 'Enhance all photos (2)' }))

    expect(await screen.findByText('1 of 2 photos enhanced in the timeline.')).toBeInTheDocument()
    expect(screen.getByLabelText('Photos that could not be enhanced')).toHaveTextContent(
      'fails.heic: Unsupported image encoding.',
    )
    expect(screen.getByRole('button', { name: 'Download all enhanced photos' })).toBeEnabled()
  })

  it('rejects empty or unsupported files with an accessible message', () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: {
        files: [
          new File(['text'], 'notes.txt', { type: 'text/plain' }),
          new File([], 'empty.jpg', { type: 'image/jpeg' }),
        ],
      },
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Some files were skipped. Choose non-empty photo or video files.',
    )
    expect(screen.queryByRole('list', { name: 'Selected media in edit order' })).toBeNull()
  })

  it('explains when a HEIC image cannot be previewed in the browser', () => {
    render(<App />)
    const photo = new File(['photo'], 'iphone-photo.HEIC', { type: 'image/heic' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [photo] },
    })
    fireEvent.error(screen.getByRole('img', { name: 'Preview iphone-photo.HEIC' }))

    expect(
      screen.getByText(/HEIC\/HEIF previews are not supported in this browser/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Your original remains unchanged/)).toBeInTheDocument()
  })

  it('explains that unsupported video conversion requires the desktop app', async () => {
    render(<App />)
    const video = new File(['video'], 'iphone-video.mov', { type: 'video/quicktime' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [video] },
    })
    fireEvent.error(screen.getByLabelText('Preview iphone-video.mov'))

    expect(
      await screen.findByText(/Open the desktop app with FFmpeg installed to preview it/),
    ).toBeInTheDocument()
  })

  it('plays the full photo sequence using each photo duration', () => {
    vi.useFakeTimers()
    render(<App />)
    const firstPhoto = new File(['first'], 'first.jpg', { type: 'image/jpeg' })
    const secondPhoto = new File(['second'], 'second.jpg', { type: 'image/jpeg' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [firstPhoto, secondPhoto] },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Photo duration for first.jpg' }), {
      target: { value: '0.5' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Select clip 2: second.jpg' }))
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Photo duration for second.jpg' }), {
      target: { value: '0.5' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Select clip 1: first.jpg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play edit' }))
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(
      within(screen.getByRole('region', { name: 'Edit preview' })).getByRole('heading', {
        name: 'second.jpg',
      }),
    ).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(screen.getByRole('button', { name: 'Play edit' })).toBeInTheDocument()
  })

  it('plays a wipe transition between timeline clips', () => {
    vi.useFakeTimers()
    render(<App />)
    const firstPhoto = new File(['first'], 'first.jpg', { type: 'image/jpeg' })
    const secondPhoto = new File(['second'], 'second.jpg', { type: 'image/jpeg' })

    fireEvent.change(screen.getByLabelText('Local media files'), {
      target: { files: [firstPhoto, secondPhoto] },
    })
    fireEvent.change(screen.getByRole('combobox', { name: 'Transition into second.jpg' }), {
      target: { value: 'wipe' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Select clip 1: first.jpg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Play edit' }))

    act(() => {
      vi.advanceTimersByTime(2600)
    })

    const incomingImage = screen.getByRole('img', { name: 'Preview second.jpg' })
    const incomingLayer = incomingImage.closest('.preview-layer')
    if (!incomingLayer) throw new Error('Expected the incoming clip preview layer')
    expect(incomingLayer).toHaveStyle({ clipPath: 'inset(0 100% 0 0)' })

    act(() => {
      vi.advanceTimersByTime(90)
    })
    expect(incomingLayer).not.toHaveStyle({ clipPath: 'inset(0 100% 0 0)' })
  })
})
