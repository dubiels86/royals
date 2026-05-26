import { NextResponse } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase'

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  return NextResponse.json({
    source: isSupabaseConfigured() ? 'supabase' : 'prisma',
    supabaseUrl: supabaseUrl ? 'Configurado' : 'No configurado',
    serviceKey: serviceKey ? 'Configurado' : 'No configurado',
    anonKey: anonKey ? 'Configurado' : 'No configurado',
  })
}
