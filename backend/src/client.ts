import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export function createClient() {
  return createSupabaseClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_API_SECRET!
  )
}
