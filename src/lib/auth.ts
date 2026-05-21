import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'

export async function getAuthSession() {
  return getServerSession(authOptions)
}

export async function isSuperAdmin(): Promise<boolean> {
  const session = await getAuthSession()
  if (!session?.user?.email) return false
  const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'
  return session.user.email === adminEmail
}

export async function requireSuperAdmin() {
  const admin = await isSuperAdmin()
  if (!admin) {
    throw new Error('No autorizado. Se requiere acceso de super administrador.')
  }
  return true
}
