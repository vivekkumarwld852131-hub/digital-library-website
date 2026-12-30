import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

// The app can render locally before a Supabase project is connected.
export const supabase = url && key ? createClient(url, key) : null
// The catalogue schema is deployed separately from the project connection.
export const catalogueSupabase = import.meta.env.VITE_SUPABASE_CATALOGUE_ENABLED === 'false' ? null : supabase
export const libraryBucket = import.meta.env.VITE_SUPABASE_BUCKET || 'library-resources'

