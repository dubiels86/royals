'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Trophy, Calendar, Users, CircleUser, BarChart3, Shield, BookOpen,
  DollarSign, ChevronDown, ChevronRight, Lock, Share2, Pencil,
  FileText, Moon, Sun, Download, UserPlus, Settings, Eye
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface UserManualProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface SectionProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function Section({ icon, title, children, defaultOpen = false }: SectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  return (
    <div className="border rounded-xl overflow-hidden mb-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          {icon}
          <span className="font-semibold text-sm">{title}</span>
        </div>
        {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 text-xs text-muted-foreground leading-relaxed space-y-2">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function UserManual({ open, onOpenChange }: UserManualProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] p-0 gap-0">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-5 w-5 text-green-500" />
            Manual de Usuario
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Guía completa para usar la aplicación Estrellas de la Capital
          </p>
        </DialogHeader>

        <ScrollArea className="px-4 pb-4 max-h-[70vh]">
          {/* Pricing Banner */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-4 mb-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-5 w-5" />
              <span className="font-bold text-lg">$15 USD</span>
              <span className="text-green-100 text-sm">por equipo / mes</span>
            </div>
            <p className="text-xs text-green-100 leading-relaxed">
              Cada equipo paga una suscripción mensual de <strong>$15 USD</strong> para acceder 
              a todas las funcionalidades de la plataforma: gestión de jugadores, estadísticas, 
              calendario, tabla de posiciones y más.
            </p>
          </div>

          {/* Overview */}
          <Section
            icon={<BookOpen className="h-4 w-4 text-green-500" />}
            title="Visión General"
            defaultOpen={true}
          >
            <p>
              <strong>Estrellas de la Capital</strong> es la plataforma oficial de gestión de la 
              Liga de Béisbol. Permite administrar equipos, jugadores, calendario de partidos, 
              estadísticas y tabla de posiciones, todo en tiempo real.
            </p>
            <p>
              La aplicación cuenta con <strong>5 secciones principales</strong> accesibles desde 
              la barra de navegación inferior, y funciones de administración para usuarios autorizados.
            </p>
          </Section>

          {/* Liga Tab */}
          <Section
            icon={<Trophy className="h-4 w-4 text-yellow-500" />}
            title="Liga - Tabla de Posiciones"
          >
            <p>
              Muestra la <strong>tabla de posiciones</strong> actualizada en tiempo real con los 
              equipos divididos en <strong>Grupo A</strong> y <strong>Grupo B</strong>.
            </p>
            <p>Para cada equipo se muestra:</p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li><strong>JJ</strong> - Juegos Jugados</li>
              <li><strong>G</strong> - Juegos Ganados</li>
              <li><strong>P</strong> - Juegos Perdidos</li>
              <li><strong>E</strong> - Juegos Empatados</li>
              <li><strong>PCT</strong> - Porcentaje de Ganados</li>
              <li><strong>CA</strong> - Carreras a Favor</li>
              <li><strong>CC</strong> - Carreras en Contra</li>
              <li><strong>DC</strong> - Diferencia de Carreras</li>
              <li><strong>RACHA</strong> - Racha actual (G=ganados, P=perdidos)</li>
              <li><strong>Ú10</strong> - Resultado en los últimos 10 juegos</li>
            </ul>
            <p>
              Los equipos se marcan con <span className="text-green-600 font-semibold">Clasifica</span> 
              (1ro y 2do de cada grupo) o <span className="text-orange-600 font-semibold">Comodín</span> 
              (3ro al 6to) según su posición para los playoffs.
            </p>
            <p>Puedes alternar entre Grupo A y Grupo B usando los botones superiores.</p>
          </Section>

          {/* Calendario Tab */}
          <Section
            icon={<Calendar className="h-4 w-4 text-blue-500" />}
            title="Calendario - Partidos"
          >
            <p>
              Muestra los partidos organizados por <strong>jornadas</strong>. Selecciona una jornada 
              usando los botones superiores (J1, J2, etc.).
            </p>
            <p>Cada partido muestra:</p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li>Estado: <strong>Programado</strong>, <strong>En Vivo</strong> o <strong>Finalizado</strong></li>
              <li>Fecha y hora del partido</li>
              <li>Resultado con R (Carreras), H (Hits), E (Errores) para partidos finalizados</li>
            </ul>
            <p>
              <Share2 className="h-3 w-3 inline" /> <strong>Compartir</strong>: Usa el botón de 
              compartir junto al título de la jornada para enviar el calendario por WhatsApp u otras redes.
            </p>
            <p>
              <Pencil className="h-3 w-3 inline" /> <strong>Editar Resultado</strong> (solo admin): 
              Permite ingresar las carreras, hits y errores de cada equipo.
            </p>
            <p>
              <FileText className="h-3 w-3 inline" /> <strong>Registrar Estadísticas</strong> (solo admin): 
              Permite registrar las estadísticas individuales de los jugadores del partido.
            </p>
          </Section>

          {/* Equipos Tab */}
          <Section
            icon={<Users className="h-4 w-4 text-purple-500" />}
            title="Equipos"
          >
            <p>
              Lista todos los equipos de la liga con su información básica: nombre, logo, 
              récord de victorias/derrotas y conteo de jugadores.
            </p>
            <p>
              Toca un equipo para ver su <strong>detalle completo</strong> con:
            </p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li>Estadísticas del equipo (promedio de bateo, jonrones, ERA, etc.)</li>
              <li>Lista de jugadores del equipo</li>
              <li>Resultados recientes</li>
            </ul>
          </Section>

          {/* Jugadores Tab */}
          <Section
            icon={<CircleUser className="h-4 w-4 text-teal-500" />}
            title="Jugadores"
          >
            <p>
              Muestra todos los jugadores de la liga con sus estadísticas. Puedes:
            </p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li><strong>Buscar</strong> por nombre usando la barra de búsqueda</li>
              <li><strong>Filtrar</strong> por posición (P, C, 1B, 2B, 3B, SS, OF, DH)</li>
              <li>Ver foto de perfil del jugador</li>
            </ul>
            <p>
              Toca un jugador para ver su <strong>perfil completo</strong> con estadísticas 
              detalladas de bateo y pitcheo.
            </p>
            <p>
              <Shield className="h-3 w-3 inline text-green-500" /> <strong>Admin</strong>: 
              Los administradores pueden agregar, editar y eliminar jugadores. Solo el admin 
              del equipo puede gestionar los jugadores de su equipo.
            </p>
            <p>
              <Eye className="h-3 w-3 inline" /> No se puede eliminar un jugador que ya tiene 
              estadísticas registradas en partidos.
            </p>
          </Section>

          {/* Estadísticas Tab */}
          <Section
            icon={<BarChart3 className="h-4 w-4 text-orange-500" />}
            title="Estadísticas"
          >
            <p>
              Muestra los <strong>líderes estadísticos</strong> de toda la liga (no por grupo):
            </p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li><strong>Promedio de Bateo (AVG)</strong> - Los mejores bateadores</li>
              <li><strong>Jonrones (HR)</strong> - Los líderes en jonrones</li>
              <li><strong>Carreras Impulsadas (RBI)</strong> - Los líderes en impulsadas</li>
              <li><strong>Bases Robadas (SB)</strong> - Los líderes en robos</li>
              <li><strong>Efectividad (ERA)</strong> - Los mejores lanzadores</li>
              <li><strong>Ponches (K)</strong> - Los líderes en ponches</li>
              <li><strong>Juegos Salvados (SV)</strong> - Los líderes en salvados</li>
            </ul>
            <p>
              También incluye resumen general de la liga: total de carreras, hits, jonrones, etc.
            </p>
          </Section>

          <Separator className="my-3" />

          {/* Auth & Admin */}
          <Section
            icon={<Shield className="h-4 w-4 text-green-500" />}
            title="Autenticación y Roles"
          >
            <p>
              La aplicación tiene dos tipos de usuarios:
            </p>
            <div className="bg-green-50 rounded-lg p-2 space-y-1.5">
              <p><strong>Super Admin</strong></p>
              <ul className="list-disc list-inside space-y-0.5 ml-2">
                <li>Acceso completo a todas las funciones</li>
                <li>Puede gestionar usuarios y equipos</li>
                <li>Ve el registro de auditoría</li>
                <li>Puede descargar el proyecto</li>
                <li>Se autentica con Google OAuth</li>
              </ul>
            </div>
            <div className="bg-blue-50 rounded-lg p-2 space-y-1.5">
              <p><strong>Admin de Equipo</strong></p>
              <ul className="list-disc list-inside space-y-0.5 ml-2">
                <li>Solo puede gestionar su equipo asignado</li>
                <li>Puede editar jugadores de su equipo</li>
                <li>Puede registrar estadísticas de partidos donde participa su equipo</li>
                <li>Puede editar resultados de partidos de su equipo</li>
              </ul>
            </div>
            <p>
              <Lock className="h-3 w-3 inline" /> Los usuarios no autenticados solo pueden 
              ver la información, no pueden hacer cambios.
            </p>
          </Section>

          {/* Settings */}
          <Section
            icon={<Settings className="h-4 w-4 text-gray-500" />}
            title="Ajustes"
          >
            <p>
              El panel de ajustes incluye:
            </p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li><strong>Gestión de Usuarios</strong> (solo super_admin): Crear, editar y eliminar admins de equipo</li>
              <li><strong>Registro de Auditoría</strong> (solo super_admin): Ver todos los cambios realizados en el sistema</li>
              <li><Moon className="h-3 w-3 inline" /> <strong>Modo Oscuro</strong>: Cambiar entre tema claro y oscuro</li>
              <li><Download className="h-3 w-3 inline" /> <strong>Descargar Proyecto</strong> (solo super_admin): Descargar el código fuente</li>
            </ul>
          </Section>

          {/* Match Stats */}
          <Section
            icon={<FileText className="h-4 w-4 text-green-500" />}
            title="Registro de Estadísticas de Partido"
          >
            <p>
              Al registrar estadísticas de un partido, puedes ingresar:
            </p>
            <div className="space-y-1.5">
              <p><strong>Estadísticas de Bateador:</strong></p>
              <ul className="list-disc list-inside space-y-0.5 ml-2">
                <li>VB (Veces al Bate), H (Hits), 2B (Dobles), 3B (Triples)</li>
                <li>HR (Jonrones), CI (Carreras Impulsadas), C (Carreras Anotadas)</li>
                <li>BB (Bases por Bolas), K (Ponches), BR (Bases Robadas)</li>
                <li>BG (Bateador Golpeado), SF (Fly de Sacrificio)</li>
              </ul>
            </div>
            <div className="space-y-1.5">
              <p><strong>Estadísticas de Lanzador:</strong></p>
              <ul className="list-disc list-inside space-y-0.5 ml-2">
                <li>IP (Innings Lanzados), K (Ponches), H (Hits Permitidos)</li>
                <li>C (Carreras Permitidas), CL (Carreras Limpias)</li>
                <li>BB (Bases por Bolas), HR (Jonrones Permitidos)</li>
                <li>G (Juego Ganado), P (Juego Perdido), SV (Juego Salvado)</li>
              </ul>
            </div>
            <p>
              Al finalizar un partido, las estadísticas se calculan automáticamente 
              y se actualizan las tablas de líderes y posiciones.
            </p>
          </Section>

          {/* Playoff Format */}
          <Section
            icon={<Trophy className="h-4 w-4 text-yellow-500" />}
            title="Formato de Playoffs"
          >
            <p>
              La clasificación para playoffs funciona así:
            </p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li><strong>Clasifican directamente</strong>: 1ro y 2do de cada grupo (4 equipos)</li>
              <li><strong>Comodín</strong>: 3ro al 6to de cada grupo (8 equipos) juegan wildcard</li>
            </ul>
            <p>
              Los badges de <span className="text-green-600 font-semibold">Clasifica</span> y{' '}
              <span className="text-orange-600 font-semibold">Comodín</span> en la tabla de 
              posiciones indican la situación de cada equipo.
            </p>
          </Section>

          <Separator className="my-3" />

          {/* Pricing Detail */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-4 border">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="h-5 w-5 text-green-600" />
              <span className="font-bold text-sm">Detalles de Precio</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span>Costo por equipo</span>
                <span className="font-bold text-green-600 text-sm">$15 USD/mes</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span>Incluye</span>
                <span className="text-right text-muted-foreground">Acceso completo a la plataforma</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span>Gestión de jugadores</span>
                <span className="text-green-600">Incluido</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span>Estadísticas en tiempo real</span>
                <span className="text-green-600">Incluido</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-200">
                <span>Calendario y resultados</span>
                <span className="text-green-600">Incluido</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span>Soporte técnico</span>
                <span className="text-green-600">Incluido</span>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mt-3 p-3 bg-green-50 rounded-xl text-center">
            <p className="text-xs text-muted-foreground">
              ¿Necesitas ayuda? Contacta al administrador de la liga
            </p>
            <p className="text-xs font-medium text-green-700 mt-1">
              dubiels86@gmail.com
            </p>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
