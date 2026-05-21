'use client'

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { SessionProvider, useSession as useNextAuthSession } from 'next-auth/react'

interface AuthContextType {
  isAdmin: boolean
  isAuthenticated: boolean
  userEmail: string | null
  userName: string | null
  userImage: string | null
  login: () => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  isAdmin: false,
  isAuthenticated: false,
  userEmail: null,
  userName: null,
  userImage: null,
  login: () => {},
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AuthInner>{children}</AuthInner>
    </SessionProvider>
  )
}

function AuthInner({ children }: { children: ReactNode }) {
  const { data: session, status } = useNextAuthSession()
  const isAuthenticated = status === 'authenticated'
  const isAdmin = isAuthenticated && (session?.user as any)?.role === 'super_admin'
  const userEmail = session?.user?.email || null
  const userName = session?.user?.name || null
  const userImage = session?.user?.image || null

  const login = useCallback(() => {
    // Redirect to Google sign-in
    window.location.href = '/api/auth/signin/google'
  }, [])

  const logout = useCallback(() => {
    window.location.href = '/api/auth/signout'
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isAdmin,
        isAuthenticated,
        userEmail,
        userName,
        userImage,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
