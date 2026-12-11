import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** True when the build received the Supabase URL and public key. */
export const isSupabaseConfigured = Boolean(url && key)

let client: SupabaseClient | null = null

/**
 * Supabase client for the public site, created on first use.
 * Guests never log in: no session is stored in the browser.
 */
export function getSupabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error('Supabase non configurato: mancano VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY')
  }
  client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return client
}

let adminClient: SupabaseClient | null = null

/**
 * Supabase client for the admin area: keeps the login session in this
 * browser (its own storage key) and refreshes it automatically.
 */
export function getAdminSupabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error('Supabase non configurato: mancano VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY')
  }
  adminClient ??= createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'pv-area-riservata' },
  })
  return adminClient
}
