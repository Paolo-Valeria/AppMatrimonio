import { getAdminSupabase } from '../../lib/supabase'

/** Login uses a username; Supabase Auth needs an email: "PaoloValeria" → "paolovaleria@example.com". */
const LOGIN_DOMAIN = 'example.com'

export function loginEmail(username: string) {
  const value = username.trim()
  return value.includes('@') ? value.toLowerCase() : `${value.toLowerCase()}@${LOGIN_DOMAIN}`
}

export interface Booking {
  id: string
  creata_il: string
  nome: string
  cognome: string
  telefono: string | null
  email: string | null
  note: string | null
}

export type MediaStatus = 'da_approvare' | 'approvata' | 'rifiutata'

export interface MediaItem {
  id: string
  caricato_il: string
  stato: MediaStatus
  revisionato_il: string | null
  tipo: 'foto' | 'video'
  percorso: string
  anteprima: string | null
  mime: string
  byte: number
  larghezza: number | null
  altezza: number | null
}

const BUCKET = 'album'
/** Signed links to private files: long enough for a working session. */
const LINK_SECONDS = 60 * 60

export async function signIn(username: string, password: string) {
  const supabase = getAdminSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(username), password })
  if (error) return { ok: false as const, reason: error.status === 400 ? ('credentials' as const) : ('network' as const) }
  return { ok: true as const }
}

export async function signOut() {
  await getAdminSupabase().auth.signOut()
}

/** True only for users listed in public.admins. */
export async function checkIsAdmin() {
  const { data, error } = await getAdminSupabase().rpc('is_admin')
  return !error && data === true
}

export async function fetchBookings(): Promise<Booking[]> {
  const { data, error } = await getAdminSupabase()
    .from('prenotazioni')
    .select('id, creata_il, nome, cognome, telefono, email, note')
    .order('creata_il', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchMedia(): Promise<MediaItem[]> {
  const { data, error } = await getAdminSupabase()
    .from('album_media')
    .select('id, caricato_il, stato, revisionato_il, tipo, percorso, anteprima, mime, byte, larghezza, altezza')
    .order('caricato_il', { ascending: false })
  if (error) throw error
  return data
}

/** Signed links for many files in one request: path → url. */
export async function signedLinks(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {}
  const { data, error } = await getAdminSupabase().storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS)
  if (error) throw error
  const links: Record<string, string> = {}
  for (const item of data) {
    if (item.path && item.signedUrl) links[item.path] = item.signedUrl
  }
  return links
}

export async function setMediaStatus(id: string, stato: MediaStatus) {
  const { error } = await getAdminSupabase()
    .from('album_media')
    .update({ stato, revisionato_il: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

/** Deletes the files first, then the row: nothing is left behind. */
export async function deleteMedia(item: MediaItem) {
  const supabase = getAdminSupabase()
  const files = [item.percorso, ...(item.anteprima ? [item.anteprima] : [])]
  const { error: storageError } = await supabase.storage.from(BUCKET).remove(files)
  if (storageError) throw storageError
  const { error } = await supabase.from('album_media').delete().eq('id', item.id)
  if (error) throw error
}
