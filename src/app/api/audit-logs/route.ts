import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'

// GET /api/audit-logs - Get audit logs (super admin only)
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const { searchParams } = request.nextUrl
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const resourceType = searchParams.get('resource_type')
    const action = searchParams.get('action')
    const userEmail = searchParams.get('user_email')

    let query = supabase
      .from('audit_logs')
      .select('id, user_email, user_role, action, resource_type, resource_id, details, team_id, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (resourceType) {
      query = query.eq('resource_type', resourceType)
    }
    if (action) {
      query = query.eq('action', action)
    }
    if (userEmail) {
      query = query.eq('user_email', userEmail)
    }

    const { data, error, count } = await query

    if (error) {
      // Table might not exist yet
      if (error.code === 'PGRST205' || error.message?.includes('Could not find')) {
        return NextResponse.json({
          logs: [],
          total: 0,
          tableExists: false,
          message: 'La tabla de auditoría no existe. Ejecuta la migración para crearla.',
        })
      }
      throw error
    }

    return NextResponse.json({
      logs: data || [],
      total: count || 0,
      tableExists: true,
    })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error fetching audit logs:', error)
    return NextResponse.json({ error: 'Error al obtener registros de auditoría' }, { status: 500 })
  }
}
