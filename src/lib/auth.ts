// Auth module - stubbed for read-only public app
// next-auth is not installed, so we provide safe defaults

export async function getAuthSession() {
  return null
}

export async function isSuperAdmin(): Promise<boolean> {
  return false
}

export async function requireSuperAdmin() {
  // In read-only mode, admin actions are not available
  throw new Error('No autorizado. Se requiere acceso de super administrador.')
}
