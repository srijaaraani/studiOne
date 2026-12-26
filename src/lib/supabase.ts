// The connection to Supabase, used for sign-in and for backing up links.
// The sign-in is kept in the phone's own storage, so you stay signed in.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { Preferences } from '@capacitor/preferences'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, syncEnabled } from './config'

const storage = {
  getItem: async (key: string) => (await Preferences.get({ key })).value,
  setItem: async (key: string, value: string) => { await Preferences.set({ key, value }) },
  removeItem: async (key: string) => { await Preferences.remove({ key }) },
}

export const supabase: SupabaseClient | null = syncEnabled
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null
