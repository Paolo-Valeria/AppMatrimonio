/**
 * Prepares a guest's file for upload, entirely in the browser:
 * - photos are scaled down (max 2560 px, JPEG) so they upload fast and use
 *   little storage; a small preview (max 640 px) is made for the grid;
 * - videos are uploaded as they are; a poster frame becomes their preview.
 * Anything that cannot be decoded is uploaded unchanged, without preview.
 */

export const MAX_FILES = 20
/** Supabase limit per file (free plan): 50 MB. */
export const MAX_BYTES = 50 * 1024 * 1024

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
}

const FULL_SIZE = 2560
const PREVIEW_SIZE = 640

export interface PreparedMedia {
  tipo: 'foto' | 'video'
  file: Blob
  mime: string
  ext: string
  preview: { blob: Blob; ext: 'webp' | 'jpg' } | null
  width: number | null
  height: number | null
}

export type FileProblem = 'type' | 'size'

/** Why a file cannot be uploaded, or null when it can. */
export function checkFile(file: File): FileProblem | null {
  if (!EXTENSIONS[normalizedType(file)]) return 'type'
  if (file.size > MAX_BYTES) return 'size'
  return null
}

/** Some browsers leave the type empty for HEIC/MOV: fall back to the extension. */
function normalizedType(file: File) {
  if (file.type) return file.type.toLowerCase()
  const ext = file.name.split('.').pop()?.toLowerCase()
  return Object.entries(EXTENSIONS).find(([, value]) => value === ext)?.[0] ?? ''
}

export async function prepareMedia(file: File): Promise<PreparedMedia> {
  const mime = normalizedType(file)
  if (mime.startsWith('video/')) return prepareVideo(file, mime)
  return preparePhoto(file, mime)
}

async function preparePhoto(file: File, mime: string): Promise<PreparedMedia> {
  const original: PreparedMedia = { tipo: 'foto', file, mime, ext: EXTENSIONS[mime], preview: null, width: null, height: null }
  // Animated GIFs would lose their animation: keep them as they are.
  if (mime === 'image/gif') return original
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return original
  }
  try {
    const full = await draw(bitmap, FULL_SIZE, 'image/jpeg', 0.86)
    const preview = await drawPreview(bitmap)
    // Keep the original when re-encoding would not make it smaller.
    const smaller = full && full.blob.size < file.size
    return {
      tipo: 'foto',
      file: smaller ? full.blob : file,
      mime: smaller ? 'image/jpeg' : mime,
      ext: smaller ? 'jpg' : EXTENSIONS[mime],
      preview,
      width: smaller ? full.width : bitmap.width,
      height: smaller ? full.height : bitmap.height,
    }
  } finally {
    bitmap.close()
  }
}

async function prepareVideo(file: File, mime: string): Promise<PreparedMedia> {
  const base: PreparedMedia = { tipo: 'video', file, mime, ext: EXTENSIONS[mime], preview: null, width: null, height: null }
  const url = URL.createObjectURL(file)
  try {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.src = url
    await withTimeout(once(video, 'loadeddata'), 8000)
    video.currentTime = Math.min(0.5, (video.duration || 1) / 2)
    await withTimeout(once(video, 'seeked'), 8000)
    const preview = await drawPreview(video, video.videoWidth, video.videoHeight)
    return { ...base, preview, width: video.videoWidth || null, height: video.videoHeight || null }
  } catch {
    return base
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function drawPreview(source: CanvasImageSource, width?: number, height?: number) {
  // WebP where the browser can encode it (not Safari), JPEG otherwise.
  const webp = await draw(source, PREVIEW_SIZE, 'image/webp', 0.8, width, height)
  if (webp?.blob.type === 'image/webp') return { blob: webp.blob, ext: 'webp' as const }
  const jpeg = await draw(source, PREVIEW_SIZE, 'image/jpeg', 0.8, width, height)
  return jpeg ? { blob: jpeg.blob, ext: 'jpg' as const } : null
}

async function draw(
  source: CanvasImageSource,
  maxSide: number,
  type: string,
  quality: number,
  sourceWidth?: number,
  sourceHeight?: number,
) {
  const w = sourceWidth ?? (source as ImageBitmap).width
  const h = sourceHeight ?? (source as ImageBitmap).height
  if (!w || !h) return null
  const scale = Math.min(1, maxSide / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const context = canvas.getContext('2d')
  if (!context) return null
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  return blob ? { blob, width: canvas.width, height: canvas.height } : null
}

function once(target: HTMLMediaElement, event: string) {
  return new Promise<void>((resolve, reject) => {
    target.addEventListener(event, () => resolve(), { once: true })
    target.addEventListener('error', () => reject(new Error('media error')), { once: true })
  })
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  return Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])
}
