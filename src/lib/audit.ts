import { supabase } from '@/lib/supabase'
import { AuthInfo } from '@/lib/auth'

export interface AuditLogEntry {
  id?: string
  user_email: string
  user_role: string
  action: string
  resource_type: string
  resource_id?: string | null
  details?: Record<string, any>
  team_id?: string | null
  ip_address?: string | null
  created_at?: string
}

/**
 * Log an audit entry to the audit_logs table.
 * Gracefully fails if the table doesn't exist.
 */
export async function logAudit(
  authInfo: AuthInfo,
  action: string,
  resourceType: string,
  resourceId?: string | null,
  details?: Record<string, any>
): Promise<void> {
  try {
    const entry: AuditLogEntry = {
      user_email: authInfo.email || 'unknown',
      user_role: authInfo.role || 'unknown',
      action,
      resource_type: resourceType,
      resource_id: resourceId || null,
      details: details || {},
      team_id: authInfo.teamId || null,
    }

    const { error } = await supabase
      .from('audit_logs')
      .insert(entry)

    if (error) {
      // Silently fail - table might not exist yet
      console.warn('Audit log failed (table may not exist):', error.message)
    }
  } catch (err) {
    // Gracefully fail - don't break the main operation
    console.warn('Audit log error:', err)
  }
}

/**
 * Check if the audit_logs table exists
 */
export async function checkAuditTableExists(): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('audit_logs')
      .select('id')
      .limit(1)

    return !error
  } catch {
    return false
  }
}
