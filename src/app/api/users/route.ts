import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'
import { logAudit } from '@/lib/audit'

const ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Map DB role to internal role
function mapRole(dbRole: string, email: string): string {
  // Super admin is always recognized by email
  if (email === ADMIN_EMAIL) return 'super_admin'
  // "admin" in DB maps to "team_admin" internally
  if (dbRole === 'admin') return 'team_admin'
  // "super_admin" in DB stays as is
  if (dbRole === 'super_admin') return 'super_admin'
  return dbRole
}

// GET /api/users - List all users (super admin only)
export async function GET() {
  try {
    await requireSuperAdmin()

    // Fetch from user_roles table
    const { data: userRoles, error } = await supabase
      .from('user_roles')
      .select('id, user_id, email, role, team_id, approved, created_at, updated_at')
      .order('role', { ascending: true })

    if (error) throw error

    // Fetch profiles for names
    const emails = (userRoles || []).map((u: any) => u.email).filter(Boolean)
    const { data: profiles } = await supabase
      .from('profiles')
      .select('email, name, avatar_url')
      .in('email', emails.length > 0 ? emails : ['__none__'])

    const profileMap = new Map((profiles || []).map((p: any) => [p.email, p]))

    // Get team info for users with team_id
    const teamIds = [...new Set((userRoles || []).map((u: any) => u.team_id).filter(Boolean))]
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, color, logo')
      .in('id', teamIds.length > 0 ? teamIds : ['00000000-0000-0000-0000-000000000000'])

    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    const result = (userRoles || []).map((ur: any) => {
      const profile = profileMap.get(ur.email)
      const team = ur.team_id ? teamMap.get(ur.team_id) : null
      // Map DB role to internal role (considering super admin by email)
      const mappedRole = mapRole(ur.role, ur.email)

      return {
        id: ur.id,
        userId: ur.user_id,
        email: ur.email,
        name: profile?.name || ur.email?.split('@')[0] || 'Sin nombre',
        avatarUrl: profile?.avatar_url || null,
        teamId: ur.team_id,
        team,
        role: mappedRole,
        isActive: ur.approved,
        createdAt: ur.created_at,
        updatedAt: ur.updated_at,
      }
    })

    return NextResponse.json(result)
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Error al obtener usuarios' }, { status: 500 })
  }
}

// POST /api/users - Create a new user/team admin (super admin only)
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin()

    const body = await request.json()
    const { email, name, password, team_id, role: userRole } = body

    if (!email || !name || !password) {
      return NextResponse.json({ error: 'Correo, nombre y contraseña son requeridos' }, { status: 400 })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const mappedRole = userRole || 'team_admin'

    // Check if email already exists in user_roles
    const { data: existing } = await supabase
      .from('user_roles')
      .select('id')
      .eq('email', normalizedEmail)
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Ya existe un usuario con este correo' }, { status: 409 })
    }

    // Validate team_id if provided
    if (team_id && mappedRole === 'team_admin') {
      const { data: team } = await supabase
        .from('teams')
        .select('id')
        .eq('id', team_id)
        .single()

      if (!team) {
        return NextResponse.json({ error: 'El equipo no existe' }, { status: 400 })
      }

      // Check if team already has an admin
      const { data: existingTeamAdmin } = await supabase
        .from('user_roles')
        .select('id, email')
        .eq('team_id', team_id)
        .eq('approved', true)
        .single()

      if (existingTeamAdmin) {
        return NextResponse.json({
          error: `Este equipo ya tiene un administrador asignado: ${existingTeamAdmin.email}`,
        }, { status: 409 })
      }
    }

    // Step 1: Create user in Supabase Auth
    let userId: string | null = null

    // Try creating via Supabase Auth admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
    })

    if (authError) {
      console.error('Supabase Auth createUser error:', authError)
      // If user already exists in auth, try to find their ID
      const { data: listData } = await supabase.auth.admin.listUsers()
      const existingUser = listData?.users?.find((u: any) => u.email === normalizedEmail)
      if (existingUser) {
        userId = existingUser.id
      } else {
        return NextResponse.json({ error: `Error al crear usuario en Auth: ${authError.message}` }, { status: 500 })
      }
    } else {
      userId = authData.user?.id || null
    }

    // Step 2: Insert into user_roles
    // Map "team_admin" back to "admin" for the database
    const dbRole = mappedRole === 'team_admin' ? 'admin' : mappedRole

    const { data: userRoleData, error: roleError } = await supabase
      .from('user_roles')
      .insert({
        user_id: userId,
        email: normalizedEmail,
        role: dbRole,
        team_id: mappedRole === 'super_admin' ? null : (team_id || null),
        approved: true,
      })
      .select('id, email, role, team_id, approved, created_at')
      .single()

    if (roleError) {
      console.error('user_roles insert error:', roleError)
      return NextResponse.json({ error: `Error al crear rol de usuario: ${roleError.message}` }, { status: 500 })
    }

    // Step 3: Insert into profiles
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        user_id: userId || normalizedEmail,
        email: normalizedEmail,
        name: name.trim(),
        role: dbRole,
        team_id: mappedRole === 'super_admin' ? null : (team_id || null),
      })

    if (profileError) {
      console.error('profiles insert error:', profileError)
      // Non-critical, continue
    }

    // Audit log
    await logAudit({ role: 'super_admin', teamId: null, email: ADMIN_EMAIL }, 'CREATE_USER', 'user', userRoleData?.id, {
      email: normalizedEmail,
      name: name.trim(),
      role: mappedRole,
      team_id: team_id || null,
    })

    return NextResponse.json({
      ...userRoleData,
      role: mappedRole, // Return mapped role
      name: name.trim(),
    }, { status: 201 })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error creating user:', error)
    return NextResponse.json({ error: 'Error al crear usuario' }, { status: 500 })
  }
}
