import NextAuth, { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user }) {
      // Only allow the super admin email
      const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'
      if (user.email === adminEmail) {
        return true
      }
      // Deny access to anyone else
      return false
    },
    async jwt({ token, user }) {
      // Add admin role to token
      if (user) {
        const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'
        token.role = user.email === adminEmail ? 'super_admin' : 'user'
      }
      return token
    },
    async session({ session, token }) {
      // Add role to session
      if (session.user) {
        (session.user as any).role = token.role
      }
      return session
    },
  },
  pages: {
    signIn: '/',
    error: '/',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }
