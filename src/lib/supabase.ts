import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ckxglwyvugjgzmfxyhxv.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDM1MDQwMCwiZXhwIjoyMDc1OTI2NDAwfQ.G8avuXlwtdMDcaatnD8zbkhCGFOZjKYKUF3keYu5aCg'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAzNTA0MDAsImV4cCI6MjA3NTkyNjQwMH0.SmNMn4m37wRAcySm2QMsl_leXWb8NGQ_J5amkSFuL8U'

// Server-side client with service role key (no auth context)
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Browser-side client with anon key (singleton pattern to avoid multiple GoTrueClient instances)
function getSupabaseBrowser() {
  if (typeof window !== 'undefined') {
    // Use global singleton to prevent multiple instances during hot-reloading
    const globalForSupabase = globalThis as typeof globalThis & {
      supabaseBrowser?: ReturnType<typeof createClient>
    }
    if (!globalForSupabase.supabaseBrowser) {
      globalForSupabase.supabaseBrowser = createClient(supabaseUrl, supabaseAnonKey)
    }
    return globalForSupabase.supabaseBrowser
  }
  // Fallback for SSR (shouldn't be used, but safe)
  return createClient(supabaseUrl, supabaseAnonKey)
}

export const supabaseBrowser = getSupabaseBrowser()
