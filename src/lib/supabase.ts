import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ckxglwyvugjgzmfxyhxv.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDM1MDQwMCwiZXhwIjoyMDc1OTI2NDAwfQ.G8avuXlwtdMDcaatnD8zbkhCGFOZjKYKUF3keYu5aCg'

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Browser-side client with anon key (for file uploads)
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAzNTA0MDAsImV4cCI6MjA3NTkyNjQwMH0.SmNMn4m37wRAcySm2QMsl_leXWb8NGQ_J5amkSFuL8U'

export const supabaseBrowser = createClient(supabaseUrl, supabaseAnonKey)
