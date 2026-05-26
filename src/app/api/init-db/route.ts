import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// POST /api/init-db - Initialize database tables (one-time setup, no auth required)
export async function POST() {
  try {
    // Check if users table already exists
    const { error: checkError } = await supabase.from('users').select('id').limit(1)

    if (!checkError) {
      return NextResponse.json({ success: true, message: 'Users table already exists' })
    }

    // Table doesn't exist, create it using pg
    const { Client } = await import('pg')

    // Try connecting via pooler first, then direct
    const connections = [
      {
        host: 'aws-0-us-east-1.pooler.supabase.com',
        port: 6543,
        database: 'postgres',
        user: 'postgres.ckxglwyvugjgzmfxyhxv',
        password: 'Estrellas2025!',
      },
      {
        host: 'db.ckxglwyvugjgzmfxyhxv.supabase.co',
        port: 5432,
        database: 'postgres',
        user: 'postgres',
        password: 'Estrellas2025!',
      },
    ]

    let client: any = null
    let lastError: any = null

    for (const config of connections) {
      try {
        const c = new Client({
          ...config,
          ssl: { rejectUnauthorized: false },
          connectionTimeoutMillis: 10000,
        })
        await c.connect()
        client = c
        break
      } catch (err: any) {
        lastError = err
        continue
      }
    }

    if (!client) {
      return NextResponse.json({
        error: `Could not connect to database: ${lastError?.message}`,
        hint: 'The users table needs to be created manually. Run the SQL in Supabase SQL Editor.',
        sql: getCreateTableSQL(),
      }, { status: 500 })
    }

    const results: string[] = []

    try {
      // Create users table
      await client.query(getCreateTableSQL())
      results.push('Tabla users creada')

      // Enable RLS
      await client.query(`ALTER TABLE users ENABLE ROW LEVEL SECURITY;`)
      results.push('RLS habilitado')

      // Create policy for service role access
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

      // Insert super admin
      const adminEmail = 'dubiels86@gmail.com'
      const { rows: existingAdmin } = await client.query(
        `SELECT id FROM users WHERE email = $1`,
        [adminEmail]
      )

      if (existingAdmin.length === 0) {
        await client.query(
          `INSERT INTO users (email, name, password, role, is_active) VALUES ($1, $2, $3, 'super_admin', true)`,
          [adminEmail, 'Super Admin', 'Estrellas2025!']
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
        sql: getCreateTableSQL(),
      }, { status: 500 })
    }
  } catch (error: any) {
    return NextResponse.json({
      error: `Server error: ${error.message}`,
      sql: getCreateTableSQL(),
    }, { status: 500 })
  }
}

function getCreateTableSQL() {
  return `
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
  `
}

// GET /api/init-db - Return the SQL to create the users table
export async function GET() {
  return NextResponse.json({
    sql: getCreateTableSQL(),
    message: 'Send a POST request to this endpoint to create the users table',
  })
}
