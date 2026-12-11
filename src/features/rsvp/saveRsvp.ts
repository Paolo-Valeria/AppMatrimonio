import { getSupabase, isSupabaseConfigured } from '../../lib/supabase'
import type { RsvpRow } from './validation'

export type SaveResult = { ok: true } | { ok: false; reason: 'network' | 'server' | 'not-configured' }

/**
 * Saves one guest's confirmation. Insert only: the public key cannot read
 * anything back (Row Level Security), so no row is returned.
 */
export async function saveRsvp(row: RsvpRow): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: false, reason: 'not-configured' }
  try {
    const { error } = await getSupabase()
      .from('prenotazioni')
      .insert(row)
      .abortSignal(AbortSignal.timeout(15_000))
    if (!error) return { ok: true }
    // Fetch failures and timeouts surface as errors without a Postgres code.
    return { ok: false, reason: error.code ? 'server' : 'network' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}
