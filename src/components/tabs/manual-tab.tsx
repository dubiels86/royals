'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { motion } from 'framer-motion'
import {
  Trophy, Calendar, Users, CircleUser, BarChart3, Settings,
  BookOpen, Shield, Lock, Share2, Moon, Sun, Download,
  DollarSign, CheckCircle2, Zap, Clock, Pencil, FileText,
  ChevronRight, Star, Smartphone
} from 'lucide-react'

const sections = [
  {
    id: 'inicio',
    title: 'Inicio Rápido',
    icon: Zap,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50 dark:bg-amber-900/30',
    content: [
      'La aplicación muestra la información de la Liga de Béisbol "Estrellas de la Capital" 2026.',
      'Navega entre las secciones usando la barra inferior o el menú hamburguesa.',
      'No necesitas iniciar sesión para ver la información de la liga.',
      'Para administrar equipos y estadísticas necesitas ser un administrador autorizado.',
    ],
  },
  {
    id: 'liga',
    title: 'Liga - Tabla de Posiciones',
    icon: Trophy,
    color: 'text-green-500',
    bgColor: 'bg-green-50 dark:bg-green-900/30',
    content: [
      'Selecciona Grupo A o Grupo B para ver la tabla de posiciones de cada grupo.',
      'Las columnas son: J (Juegos), G (Ganados), P (Perdidos), PCT (Porcentaje), CA (Carreras a favor), CP (Carreras en contra), DC (Diferencia de carreras).',
      'Los equipos en verde (1ro-2do) clasifican directamente a playoff.',
      'Los equipos en amarillo (3ro-6to) entran como comodín.',
      'Debajo de la tabla aparecen los líderes de jonrones y carreras impulsadas de toda la liga.',
    ],
  },
  {
    id: 'calendario',
    title: 'Calendario de Partidos',
    icon: Calendar,
    color: 'text-green-500',
    bgColor: 'bg-green-50 dark:bg-green-900/30',
    content: [
      'Se carga automáticamente la jornada actual o la próxima si ya pasó la fecha.',
      'Usa los botones J1, J2, J3... para navegar entre jornadas.',
      'El punto verde indica la jornada actual.',
      'Cada partido muestra: estado (Programado, En Vivo, Finalizado), fecha y resultado.',
      'Los partidos finalizados muestran el marcador R (Carreras), H (Hits), E (Errores).',
      'Usa el botón de compartir para enviar el calendario por WhatsApp, Telegram, X o Facebook.',
    ],
  },
  {
    id: 'equipos',
    title: 'Equipos',
    icon: Users,
    color: 'text-green-500',
    bgColor: 'bg-green-50 dark:bg-green-900/30',
    content: [
      'Toca un equipo para ver su información detallada: estadísticas, jugadores y resultados recientes.',
      'Cada equipo muestra su récord (G-P), porcentaje de victorias y diferencia de carreras.',
      'La sección de resultados recientes muestra los últimos partidos del equipo.',
      'Solo los administradores pueden editar la información del equipo asignado.',
    ],
  },
  {
    id: 'jugadores',
    title: 'Jugadores',
    icon: CircleUser,
    color: 'text-green-500',
    bgColor: 'bg-green-50 dark:bg-green-900/30',
    content: [
      'Busca jugadores por nombre usando la barra de búsqueda.',
      'Filtra por posición: Lanzador, Receptor, Infield, Outfield.',
      'Toca un jugador para ver sus estadísticas completas (bateo y pitcheo).',
      'Los administradores pueden agregar, editar o eliminar jugadores de su equipo.',
      'Los jugadores con estadísticas registradas no pueden ser eliminados.',
      'Al agregar o editar un jugador se puede subir su foto de perfil.',
    ],
  },
  {
    id: 'estadisticas',
    title: 'Estadísticas',
    icon: BarChart3,
    color: 'text-green-500',
    bgColor: 'bg-green-50 dark:bg-green-900/30',
    content: [
      'Muestra los líderes de la liga en diferentes categorías de bateo y pitcheo.',
      'Las estadísticas son de toda la liga (no se dividen por grupo).',
      'Categorías de bateo: AVG (Promedio), HR (Jonrones), RBI (Impulsadas), H (Hits), R (Carreras), SB (Bases robadas).',
      'Categorías de pitcheo: ERA (Efectividad), K (Ponches), W (Ganados), SV (Salvados), IP (Entradas).',
      'Las estadísticas se actualizan cuando se registran los eventos de cada partido.',
    ],
  },
  {
    id: 'admin',
    title: 'Panel de Administración',
    icon: Shield,
    color: 'text-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-900/30',
    content: [
      'Para acceder como administrador, toca "Admin" en la esquina superior derecha.',
      'El Super Admin (dubiels86@gmail.com) tiene acceso completo a todo el sistema.',
      'Cada equipo tiene un administrador asignado que solo puede gestionar su equipo.',
      'Los administradores de equipo pueden: editar jugadores, registrar estadísticas y editar resultados de sus partidos.',
      'Los administradores NO pueden editar otros equipos ni partidos donde no participa su equipo.',
    ],
  },
  {
    id: 'editar-partidos',
    title: 'Editar Partidos y Estadísticas',
    icon: Pencil,
    color: 'text-gray-500',
    bgColor: 'bg-gray-50 dark:bg-gray-800',
    content: [
      'En el Calendario, los administradores ven botones adicionales en los partidos de su equipo.',
      'Botón lápiz: Editar resultado del partido (Carreras, Hits, Errores por equipo).',
      'Botón hoja: Registrar estadísticas individuales de los jugadores del partido.',
      'Al finalizar un partido (toggle "Finalizar"), se actualiza la tabla de posiciones automáticamente.',
      'Las estadísticas se registran por evento: tipo (jonrón, hit, ponche, etc.), inning y valor.',
    ],
  },
  {
    id: 'ajustes',
    title: 'Ajustes (Solo Super Admin)',
    icon: Settings,
    color: 'text-gray-500',
    bgColor: 'bg-gray-50 dark:bg-gray-800',
    content: [
      'Solo el Super Admin puede acceder a la sección de Ajustes.',
      'Gestión de usuarios: crear, editar y eliminar administradores de equipo.',
      'Cada usuario se asigna a un equipo específico.',
      'Rastreo de auditoría: registro de todos los cambios realizados en el sistema.',
      'Migración de base de datos: ejecutar migraciones SQL (solo si es necesario).',
    ],
  },
  {
    id: 'funciones',
    title: 'Funciones Adicionales',
    icon: Star,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50 dark:bg-amber-900/30',
    content: [
      { icon: Moon, text: 'Modo Oscuro: Toca el ícono de luna/sol en el header para alternar entre modo claro y oscuro.' },
      { icon: Share2, text: 'Compartir Calendario: Envía la jornada por WhatsApp, Telegram, X o Facebook.' },
      { icon: Download, text: 'Descargar Proyecto: Solo Super Admin. Descarga el código fuente completo como ZIP.' },
      { icon: Smartphone, text: 'Responsive: La app se adapta a móvil, tablet y desktop.' },
    ],
  },
]

const faqs = [
  {
    q: '¿Cómo me registro como administrador de equipo?',
    a: 'El Super Admin debe crear tu cuenta desde Ajustes → Agregar Usuario. Se asigna tu correo, contraseña y equipo.',
  },
  {
    q: '¿Puedo ver la información sin iniciar sesión?',
    a: 'Sí, toda la información de la liga es pública. Solo necesitas iniciar sesión para hacer cambios como administrador.',
  },
  {
    q: '¿Por qué no puedo editar un partido?',
    a: 'Solo puedes editar partidos donde participa tu equipo asignado. Si eres Super Admin puedes editar cualquier partido.',
  },
  {
    q: '¿Cómo se calcula la tabla de posiciones?',
    a: 'Se calcula automáticamente según los resultados de los partidos finalizados: victorias, derrotas, porcentaje, carreras y diferencia.',
  },
  {
    q: '¿Puedo eliminar un jugador que ya jugó?',
    a: 'No. Los jugadores que tienen estadísticas registradas no pueden ser eliminados para preservar la integridad de los datos.',
  },
  {
    q: '¿Cómo comparto el calendario?',
    a: 'En la sección Calendario, toca el ícono de compartir junto al título de la jornada. Elige la red social o copia el texto.',
  },
]

export default function ManualTab() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Header Card */}
      <Card className="rounded-2xl shadow-sm border-0 bg-gradient-to-br from-green-500 to-green-700 text-white overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Manual de Usuario</h1>
              <p className="text-xs text-green-100">Estrellas de la Capital 2026</p>
            </div>
          </div>
          <p className="text-sm text-green-50 leading-relaxed">
            Guía completa para usar la aplicación de la Liga de Béisbol. 
            Aquí encontrarás todo lo que necesitas saber para navegar y administrar la liga.
          </p>
        </CardContent>
      </Card>

      {/* Pricing Card */}
      <Card className="rounded-2xl shadow-sm border-0 bg-gradient-to-br from-amber-400 to-amber-600 text-white overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Costo por Equipo</h2>
              <p className="text-xs text-amber-100">Inversión en gestión profesional</p>
            </div>
          </div>
          <div className="bg-white/15 rounded-xl p-4 mb-3">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold">$15</span>
              <span className="text-sm font-medium text-amber-100">USD / mes</span>
            </div>
            <p className="text-xs text-amber-100 mt-1">por equipo inscrito en la liga</p>
          </div>
          <div className="space-y-2">
            {[
              'Gestión completa de tu equipo y jugadores',
              'Registro de estadísticas en tiempo real',
              'Calendario de partidos compartible',
              'Tabla de posiciones actualizada automáticamente',
              'Acceso desde cualquier dispositivo',
              'Soporte técnico incluido',
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-100 shrink-0" />
                <span className="text-xs text-amber-50">{item}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Sections */}
      {sections.map((section, index) => {
        const Icon = section.icon
        return (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
          >
            <Card className="rounded-2xl shadow-sm border-0 bg-white dark:bg-gray-900">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${section.bgColor}`}>
                    <Icon className={`h-4 w-4 ${section.color}`} />
                  </div>
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {section.content.map((item, i) => {
                    if (typeof item === 'string') {
                      return (
                        <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
                          <ChevronRight className="h-3 w-3 text-green-500 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      )
                    }
                    // Item with custom icon
                    const ItemIcon = item.icon
                    return (
                      <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
                        <ItemIcon className="h-3 w-3 text-green-500 mt-0.5 shrink-0" />
                        <span>{item.text}</span>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}

      {/* FAQ */}
      <Card className="rounded-2xl shadow-sm border-0 bg-white dark:bg-gray-900">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/30">
              <FileText className="h-4 w-4 text-purple-500" />
            </div>
            Preguntas Frecuentes
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-3">
          {faqs.map((faq, i) => (
            <div key={i} className="border-b border-gray-100 dark:border-gray-800 last:border-0 pb-3 last:pb-0">
              <p className="text-xs font-semibold text-foreground mb-1">{faq.q}</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Footer */}
      <Card className="rounded-2xl shadow-sm border-0 bg-white dark:bg-gray-900">
        <CardContent className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
              <span className="text-[10px]">⚾</span>
            </div>
            <span className="font-bold text-sm estrellas-title">Estrellas de la Capital</span>
          </div>
          <p className="text-[10px] text-muted-foreground">Temporada 2026 • Mayo - Julio</p>
          <p className="text-[10px] text-muted-foreground mt-1">Versión 1.0</p>
        </CardContent>
      </Card>
    </motion.div>
  )
}
