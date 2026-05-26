import { NextResponse } from 'next/server'
import archiver from 'archiver'
import { Readable } from 'stream'
import { readdir, readFile, stat } from 'fs/promises'
import { join, relative } from 'path'
import { requireSuperAdmin } from '@/lib/auth'

const PROJECT_ROOT = process.cwd()

// Directories and files to exclude from the ZIP
const EXCLUDE_PATTERNS = [
  'node_modules',
  '.next',
  '.git',
  '.env',
  '.env.local',
  'dev.log',
  'db/database.db',
  'db/database.db-journal',
]

async function* walkDir(dir: string, baseDir: string): AsyncGenerator<string> {
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    const relPath = relative(baseDir, fullPath)

    if (EXCLUDE_PATTERNS.some(p => relPath.startsWith(p) || entry.name === p)) {
      continue
    }

    if (entry.isDirectory()) {
      yield* walkDir(fullPath, baseDir)
    } else if (entry.isFile()) {
      yield fullPath
    }
  }
}

export async function GET() {
  // Only super admin can download the project
  const adminCheck = await requireSuperAdmin()
  if (adminCheck) return adminCheck

  try {
    const archive = archiver('zip', { zlib: { level: 9 } })

    const chunks: Buffer[] = []
    const stream = Readable.from(archive)

    stream.on('data', (chunk: Buffer) => chunks.push(chunk))

    const archiveDone = new Promise<Buffer>((resolve, reject) => {
      archive.on('end', () => resolve(Buffer.concat(chunks)))
      archive.on('error', reject)
    })

    // Add project files
    const files: string[] = []
    for await (const file of walkDir(PROJECT_ROOT, PROJECT_ROOT)) {
      files.push(file)
    }

    // Key root files to include
    const rootFiles = [
      'package.json',
      'bun.lockb',
      'tsconfig.json',
      'next.config.ts',
      'postcss.config.mjs',
      'tailwind.config.ts',
      'components.json',
    ]

    for (const file of rootFiles) {
      try {
        const filePath = join(PROJECT_ROOT, file)
        const s = await stat(filePath)
        if (s.isFile()) {
          const content = await readFile(filePath)
          archive.append(content, { name: file })
        }
      } catch {
        // File doesn't exist, skip
      }
    }

    // Add src directory
    for (const file of files) {
      const relPath = relative(PROJECT_ROOT, file)
      if (relPath.startsWith('src/')) {
        try {
          const content = await readFile(file)
          archive.append(content, { name: relPath })
        } catch {
          // Skip unreadable files
        }
      }
    }

    // Add prisma directory
    for (const file of files) {
      const relPath = relative(PROJECT_ROOT, file)
      if (relPath.startsWith('prisma/')) {
        try {
          const content = await readFile(file)
          archive.append(content, { name: relPath })
        } catch {
          // Skip unreadable files
        }
      }
    }

    // Add .env.example with placeholder values
    const envExample = `# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key

# Google OAuth (optional)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
`
    archive.append(envExample, { name: '.env.example' })

    // Add README
    const readme = `# Estrellas de la Capital - Liga de Béisbol 2026

Aplicación de gestión de la Liga de Béisbol "Estrellas de la Capital" 2026.

## Características
- 📊 Tabla de posiciones (Grupos A y B)
- 📅 Calendario de partidos por jornada
- ⚾ Registro de estadísticas de jugadores
- 👥 Gestión de equipos y jugadores
- 🔐 Sistema de autenticación y roles (Super Admin / Admin de Equipo)
- 🌙 Modo oscuro
- 📤 Compartir calendario por redes sociales
- 📝 Registro de auditoría

## Tech Stack
- Next.js 16 + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Supabase (PostgreSQL + Auth + Storage)
- NextAuth.js v4
- TanStack Query + Zustand

## Instalación
\`\`\`bash
bun install
cp .env.example .env.local
# Editar .env.local con tus credenciales
bun run db:push
bun run dev
\`\`\`

## Estructura
- \`src/app/\` - Páginas y API routes
- \`src/components/\` - Componentes React
- \`src/lib/\` - Utilidades y configuración
- \`prisma/\` - Schema de base de datos
`
    archive.append(readme, { name: 'README.md' })

    archive.finalize()

    const zipBuffer = await archiveDone

    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="estrellas-capital-2026.zip"',
        'Content-Length': zipBuffer.length.toString(),
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Error generando descarga', details: error.message },
      { status: 500 }
    )
  }
}
