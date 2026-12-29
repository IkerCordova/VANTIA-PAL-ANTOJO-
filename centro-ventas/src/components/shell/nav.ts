import { Activity, CalendarDays, ChartNoAxesColumn, KanbanSquare, LayoutDashboard, ListChecks, PhoneOutgoing, Settings, Users } from 'lucide-react';

export const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/prospeccion/', label: 'Prospección', icon: PhoneOutgoing },
  { href: '/pipeline/', label: 'Pipeline comercial', icon: KanbanSquare },
  { href: '/prospectos/', label: 'Prospectos', icon: Users },
  { href: '/agenda/', label: 'Agenda', icon: CalendarDays },
  { href: '/tareas/', label: 'Tareas', icon: ListChecks },
  { href: '/actividad/', label: 'Actividad', icon: Activity },
  { href: '/estadisticas/', label: 'Estadísticas', icon: ChartNoAxesColumn },
] as const;
export const SETTINGS_NAV = { href: '/configuracion/', label: 'Configuración', icon: Settings } as const;

export const isActive = (path: string, href: string) => {
  const p = path.endsWith('/') ? path : `${path}/`;
  return p === href || (href === '/prospectos/' && p === '/prospecto/');
};
