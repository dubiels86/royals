import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'

export async function getAuthSession() {
  return getServerSession(authOptions)
}

export async function isSuperAdmin(): Promise<boolean> {
  const session = await getAuthSession()
  return session?.user ? (session.user as any).role === 'super_admin' : false
}

export async function requireSuperAdmin() {
  const isAdmin = await isSuperAdmin()
  if (!isAdmin) {
    throw new Error('No autorizado. Se requiere acceso de super administrador.')
  }
}
