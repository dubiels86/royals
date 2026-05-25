import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'
import { logAudit } from '@/lib/audit'

const ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'

// PUT /api/users/[id] - Update a user (super admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin()

    const { id } = await params
    const body = await request.json()
    const { email, name, password, team_id, role, is_active } = body

    // Verify user exists in user_roles
    const { data: existing, error: findError } = await supabase
      .from('user_roles')
      .select('id, user_id, email, role, team_id, approved')
      .eq('id', id)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    const newTeamId = team_id !== undefined ? team_id : existing.team_id
    const mappedRole = role || (existing.role === 'admin' ? 'team_admin' : existing.role)
    const dbRole = mappedRole === 'team_admin' ? 'admin' : mappedRole

    // If assigning a team, check if that team already has an admin
    if (newTeamId && mappedRole === 'team_admin') {
      const { data: teamAdmin } = await supabase
        .from('user_roles')
        .select('id, email')
        .eq('team_id', newTeamId)
        .eq('approved', true)
        .single()

      // Allow if the admin is the same user being edited
      if (teamAdmin && teamAdmin.id !== id) {
        return NextResponse.json({
          error: `Este equipo ya tiene un administrador asignado: ${teamAdmin.email}`,
        }, { status: 409 })
      }
    }

    // Check email uniqueness if changing
    if (email && email !== existing.email) {
      const { data: emailCheck } = await supabase
        .from('user_roles')
        .select('id')
        .eq('email', email.trim().toLowerCase())
        .single()

      if (emailCheck) {
        return NextResponse.json({ error: 'Ya existe un usuario con este correo' }, { status: 409 })
      }
    }

    // Update user_roles
    const updateData: any = { updated_at: new Date().toISOString() }
    if (email !== undefined) updateData.email = email.trim().toLowerCase()
    if (role !== undefined) updateData.role = dbRole
    if (team_id !== undefined) updateData.team_id = mappedRole === 'super_admin' ? null : (team_id || null)
    if (is_active !== undefined) updateData.approved = is_active

    const { data: updatedRole, error: updateError } = await supabase
      .from('user_roles')
      .update(updateData)
      .eq('id', id)
      .select('id, user_id, email, role, team_id, approved, updated_at')
      .single()

    if (updateError) throw updateError

    // Update profiles table
    const profileUpdate: any = { updated_at: new Date().toISOString() }
    if (name !== undefined) profileUpdate.name = name.trim()
    if (email !== undefined) profileUpdate.email = email.trim().toLowerCase()
    if (role !== undefined) profileUpdate.role = dbRole
    if (team_id !== undefined) profileUpdate.team_id = mappedRole === 'super_admin' ? null : (team_id || null)

    await supabase
      .from('profiles')
      .update(profileUpdate)
      .eq('email', existing.email)

    // Update password if provided
    if (password?.trim() && existing.user_id) {
      const { error: pwdError } = await supabase.auth.admin.updateUserById(
        existing.user_id,
        { password: password.trim() }
      )
      if (pwdError) {
        console.error('Password update error:', pwdError)
        // Non-critical, the role/profile were updated
      }
    }

    // Return with mapped role
    const result = {
      ...updatedRole,
      role: mappedRole,
      isActive: updatedRole.approved,
    }

    // Audit log
    await logAudit({ role: 'super_admin', teamId: null, email: ADMIN_EMAIL }, 'UPDATE_USER', 'user', id, {
      targetEmail: existing.email,
      changes: Object.keys(updateData).filter(k => k !== 'updated_at'),
      newRole: mappedRole,
      newTeamId: team_id || null,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Error al actualizar usuario' }, { status: 500 })
  }
}

// DELETE /api/users/[id] - Deactivate a user (super admin only)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin()

    const { id } = await params

    // Verify user exists
    const { data: existing, error: findError } = await supabase
      .from('user_roles')
      .select('id, user_id, email, role')
      .eq('id', id)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    // Don't allow deactivating super admin
    if (existing.role === 'super_admin') {
      return NextResponse.json({ error: 'No se puede eliminar el super administrador' }, { status: 403 })
    }

    // Soft delete - set approved to false
    const { error } = await supabase
      .from('user_roles')
      .update({ approved: false, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw error

    // Audit log
    await logAudit({ role: 'super_admin', teamId: null, email: ADMIN_EMAIL }, 'DEACTIVATE_USER', 'user', id, {
      targetEmail: existing.email,
    })

    return NextResponse.json({ message: 'Usuario desactivado correctamente' })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error deleting user:', error)
    return NextResponse.json({ error: 'Error al eliminar usuario' }, { status: 500 })
  }
}
