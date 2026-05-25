import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'

// POST /api/migrate-users - Create users table if it doesn't exist
export async function POST(request: NextRequest) {
  try {
    const authInfo = await requireSuperAdmin()
    if (authInfo.role !== 'super_admin') {
      return NextResponse.json({ error: 'No autorizado. Se requiere super administrador.' }, { status: 403 })
    }

    // Check if users table exists
    const { error: checkError } = await supabase.from('users').select('id').limit(1)

    if (!checkError) {
      return NextResponse.json({ success: true, message: 'Users table already exists' })
    }

    // Table doesn't exist, create it using pg connection
    let dbPassword: string | undefined

    try {
      const body = await request.json()
      dbPassword = body.dbPassword
    } catch {
      // No body provided
    }

    if (!dbPassword) {
      return NextResponse.json({
        error: 'Database password is required to create the users table',
        needsPassword: true,
        hint: 'Find it in: Supabase Dashboard → Settings → Database → Database password',
      }, { status: 400 })
    }

    const { Client } = await import('pg')
    const client = new Client({
      host: 'aws-0-us-east-1.pooler.supabase.com',
      port: 6543,
      database: 'postgres',
      user: 'postgres.ckxglwyvugjgzmfxyhxv',
      password: dbPassword,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 15000,
    })

    try {
      await client.connect()
    } catch (connErr: any) {
      return NextResponse.json({
        error: `Connection failed: ${connErr.message}. Make sure the database password is correct.`,
        needsPassword: true,
      }, { status: 400 })
    }

    const results: string[] = []

    try {
      // Create users table
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          password TEXT NOT NULL,
          team_id UUID REFERENCES teams(id) ON DELETE SET NULL,
          role TEXT NOT NULL DEFAULT 'team_admin' CHECK (role IN ('super_admin', 'team_admin')),
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `)
      results.push('Tabla users creada')

      // Enable RLS
      await client.query(`ALTER TABLE users ENABLE ROW LEVEL SECURITY;`)
      results.push('RLS habilitado')

      // Create policies
      await client.query(`DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'users' AND policyname = 'Service role full access') THEN
          CREATE POLICY "Service role full access" ON users FOR ALL USING (true) WITH CHECK (true);
        END IF;
      END $$;`)
      results.push('Política de acceso creada')

      // Create indexes
      await client.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`)
      await client.query(`CREATE INDEX IF NOT EXISTS idx_users_team_id ON users(team_id);`)
      results.push('Índices creados')

      // Insert super admin if not exists
      const adminEmail = process.env.SUPER_ADMIN_EMAIL || 'dubiels86@gmail.com'
      const adminPassword = process.env.SUPER_ADMIN_PASSWORD || 'Estrellas2025!'

      const { rows: existingAdmin } = await client.query(
        `SELECT id FROM users WHERE email = $1`,
        [adminEmail]
      )

      if (existingAdmin.length === 0) {
        await client.query(
          `INSERT INTO users (email, name, password, role, is_active) VALUES ($1, $2, $3, 'super_admin', true)`,
          [adminEmail, 'Super Admin', adminPassword]
        )
        results.push('Super admin creado')
      } else {
        results.push('Super admin ya existe')
      }

      await client.end()

      return NextResponse.json({ success: true, results })
    } catch (queryErr: any) {
      await client.end()
      return NextResponse.json({
        error: `SQL execution failed: ${queryErr.message}`,
        partialResults: results,
      }, { status: 500 })
    }
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    return NextResponse.json({ error: `Server error: ${error.message}` }, { status: 500 })
  }
}
