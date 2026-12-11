import { getSupabase, isSupabaseConfigured } from '../../lib/supabase'
import type { PreparedMedia } from './prepareMedia'

const BUCKET = 'album'
const LINK_SECONDS = 60 * 60

/** An approved photo or video, as guests see it. */
export interface GalleryItem {
  id: string
  caricato_il: string
  tipo: 'foto' | 'video'
  percorso: string
  anteprima: string | null
  larghezza: number | null
  altezza: number | null
}

/** Approved items only (Row Level Security hides everything else), newest first. */
export async function fetchApproved(): Promise<GalleryItem[]> {
  if (!isSupabaseConfigured) return []
  const { data, error } = await getSupabase()
    .from('album_media')
    .select('id, caricato_il, tipo, percorso, anteprima, larghezza, altezza')
    .order('caricato_il', { ascending: false })
  if (error) throw error
  return data
}

/** The album bucket is private: files are opened through short-lived signed links. */
export async function signedLinks(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {}
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS)
  if (error) throw error
  const links: Record<string, string> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) links[item.path] = item.signedUrl
  }
  return links
}

/** Uploads the file (and its preview), then registers it as "da approvare". */
export async function uploadMedia(media: PreparedMedia) {
  const supabase = getSupabase()
  const id = crypto.randomUUID()
  const percorso = `originali/${id}.${media.ext}`
  const storage = supabase.storage.from(BUCKET)

  const { error: fileError } = await storage.upload(percorso, media.file, { contentType: media.mime, upsert: false })
  if (fileError) throw fileError

  let anteprima: string | null = null
  if (media.preview) {
    const path = `anteprime/${id}.${media.preview.ext}`
    const { error } = await storage.upload(path, media.preview.blob, {
      contentType: media.preview.ext === 'webp' ? 'image/webp' : 'image/jpeg',
      upsert: false,
    })
    // A missing preview is not fatal: the album falls back to the photo itself.
    if (!error) anteprima = path
  }

  const { error } = await supabase.from('album_media').insert({
    tipo: media.tipo,
    percorso,
    anteprima,
    mime: media.mime,
    byte: media.file.size,
    larghezza: media.width,
    altezza: media.height,
  })
  if (error) throw error
}
