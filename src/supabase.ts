import { createClient } from '@supabase/supabase-js'
// lu avant createClient, qui efface le fragment d'URL
export const choisirMdp = /type=(recovery|invite)/.test(location.hash)
export const db = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
