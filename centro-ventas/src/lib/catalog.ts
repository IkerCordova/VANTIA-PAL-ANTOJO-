import type { ActivityType, EventType, Outcome, Priority, Settings, Stage, TaskStatus } from './types';

export interface StageInfo { id: Stage; label: string; short: string; probability: number; main: boolean }

export const STAGES: StageInfo[] = [
  { id: 'por_prospectar', label: 'Por prospectar', short: 'Por prospectar', probability: 5, main: true },
  { id: 'primer_contacto', label: 'Primer contacto pendiente', short: '1er contacto', probability: 10, main: true },
  { id: 'contactado', label: 'Contactado', short: 'Contactado', probability: 20, main: true },
  { id: 'seguimiento', label: 'En seguimiento', short: 'Seguimiento', probability: 30, main: true },
  { id: 'visita', label: 'Visita / Reunión', short: 'Visita', probability: 50, main: true },
  { id: 'propuesta', label: 'Propuesta enviada', short: 'Propuesta', probability: 60, main: true },
  { id: 'negociacion', label: 'Negociación', short: 'Negociación', probability: 80, main: true },
  { id: 'ganado', label: 'Cliente ganado', short: 'Ganado', probability: 100, main: true },
  { id: 'no_contesto', label: 'No contestó', short: 'No contestó', probability: 5, main: false },
  { id: 'no_interesado', label: 'No interesado', short: 'No interesado', probability: 0, main: false },
  { id: 'recontactar', label: 'Recontactar después', short: 'Recontactar', probability: 10, main: false },
  { id: 'perdido', label: 'Perdido', short: 'Perdido', probability: 0, main: false },
];
export const MAIN_STAGES = STAGES.filter((s) => s.main);
export const EXTRA_STAGES = STAGES.filter((s) => !s.main);
export const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<Stage, StageInfo>;
export const stageIndex = (s: Stage) => STAGES.findIndex((x) => x.id === s);

/** Etapas sin trabajo pendiente: no generan sugerencias ni suman al pipeline */
export const CLOSED: ReadonlySet<Stage> = new Set<Stage>(['ganado', 'no_interesado', 'perdido']);
export const isOpen = (s: Stage) => !CLOSED.has(s);
/** Etapas de prospección en frío */
export const COLD: ReadonlySet<Stage> = new Set<Stage>(['por_prospectar', 'primer_contacto', 'no_contesto']);

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'baja', label: 'Baja' },
  { id: 'media', label: 'Media' },
  { id: 'alta', label: 'Alta' },
  { id: 'urgente', label: 'Urgente' },
];
export const PRIORITY_LABEL = Object.fromEntries(PRIORITIES.map((p) => [p.id, p.label])) as Record<Priority, string>;
export const priorityRank = (p: Priority) => PRIORITIES.findIndex((x) => x.id === p);

export const EVENT_TYPES: { id: EventType; label: string }[] = [
  { id: 'llamada', label: 'Llamada' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'seguimiento', label: 'Seguimiento' },
  { id: 'visita', label: 'Visita física' },
  { id: 'reunion', label: 'Reunión' },
  { id: 'propuesta', label: 'Presentación de propuesta' },
  { id: 'cierre', label: 'Cierre comercial' },
];
export const EVENT_LABEL = Object.fromEntries(EVENT_TYPES.map((e) => [e.id, e.label])) as Record<EventType, string>;

export const TASK_STATUS: { id: TaskStatus; label: string }[] = [
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'en_progreso', label: 'En progreso' },
  { id: 'completada', label: 'Completada' },
];

export const OUTCOME_LABEL: Record<Outcome, string> = {
  no_contesto: 'No contestó',
  contesto: 'Contestó',
  interesado: 'Interesado',
  rechazo: 'Rechazó',
  numero_incorrecto: 'Número incorrecto',
  enviado: 'Enviado',
};

export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  creado: 'Prospecto agregado',
  llamada: 'Llamada realizada',
  whatsapp: 'WhatsApp enviado',
  correo: 'Correo enviado',
  respuesta: 'Respuesta recibida',
  visita: 'Visita realizada',
  reunion: 'Reunión realizada',
  propuesta: 'Propuesta enviada',
  nota: 'Nota',
  etapa: 'Cambio de etapa',
  programado: 'Actividad programada',
  reprogramado: 'Actividad reprogramada',
  cancelado: 'Actividad cancelada',
  completado: 'Actividad completada',
  ganado: 'Cliente ganado',
};

export const CHANNELS = ['Llamada', 'WhatsApp', 'Correo', 'Visita', 'Instagram', 'Facebook', 'Otro'];
export const SOURCES = ['Google Maps', 'Instagram', 'Facebook', 'Recorrido en calle', 'Recomendación', 'Sitio web', 'Otro'];
/** Los servicios del catálogo VANTIA */
export const SERVICES = [
  'Menú digital QR', 'Sitio web', 'Identidad visual', 'Diseño promocional', 'Fotografía de producto',
  'Contenido para redes', 'Chatbots y automatización', 'Tarjetas NFC',
];
export const CATEGORIES = [
  'Restaurante', 'Cafetería', 'Bar', 'Antojitos y postres', 'Barbería y estética', 'Estudio de tatuajes', 'Gimnasio',
  'Tienda', 'Salud y consultorios', 'Hotel', 'Inmobiliaria', 'Automotriz', 'Servicios profesionales', 'Otro',
];

export const DEFAULT_SETTINGS: Settings = {
  staleDays: 5,
  stuckDays: 14,
  retryDays: 2,
  proposalDays: 3,
  dailyGoal: 20,
  waTemplate: '',
  snoozed: {},
};
