/** Los nombres coinciden con las columnas de supabase/migrations/0001_vantia.sql */

export type Stage =
  | 'por_prospectar' | 'primer_contacto' | 'contactado' | 'seguimiento' | 'visita' | 'propuesta' | 'negociacion' | 'ganado'
  | 'no_contesto' | 'no_interesado' | 'recontactar' | 'perdido';
export type Priority = 'baja' | 'media' | 'alta' | 'urgente';
export type EventType = 'llamada' | 'whatsapp' | 'seguimiento' | 'visita' | 'reunion' | 'propuesta' | 'cierre';
export type EventStatus = 'programado' | 'completado' | 'cancelado';
export type TaskStatus = 'pendiente' | 'en_progreso' | 'completada';
export type ActivityType =
  | 'creado' | 'llamada' | 'whatsapp' | 'correo' | 'respuesta' | 'visita' | 'reunion' | 'propuesta'
  | 'nota' | 'etapa' | 'programado' | 'reprogramado' | 'cancelado' | 'completado' | 'ganado';
export type Outcome = 'no_contesto' | 'contesto' | 'interesado' | 'rechazo' | 'numero_incorrecto' | 'enviado';

export interface Prospect {
  id: string;
  user_id: string;
  name: string;
  contact_name: string;
  category: string;
  description: string;
  city: string;
  address: string;
  website: string;
  instagram: string;
  facebook: string;
  phone: string;
  whatsapp: string;
  email: string;
  phone_invalid: boolean;
  stage: Stage;
  priority: Priority;
  source: string;
  service: string;
  value: number;
  probability: number;
  owner_name: string;
  notes: string;
  first_contact_at: string | null;
  first_contact_channel: string | null;
  last_contact_at: string | null;
  last_contact_result: string | null;
  stage_changed_at: string;
  won_at: string | null;
  won_value: number | null;
  created_at: string;
  updated_at: string;
}

export interface CrmEvent {
  id: string;
  user_id: string;
  prospect_id: string | null;
  type: EventType;
  title: string;
  notes: string;
  location: string;
  due_date: string;
  due_time: string | null;
  duration_min: number;
  priority: Priority;
  status: EventStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  prospect_id: string | null;
  title: string;
  description: string;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  status: TaskStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  prospect_id: string;
  type: ActivityType;
  outcome: Outcome | null;
  detail: string;
  notes: string;
  amount: number | null;
  occurred_at: string;
  created_at: string;
}

export interface StageChange {
  id: string;
  user_id: string;
  prospect_id: string;
  from_stage: Stage | null;
  to_stage: Stage;
  changed_at: string;
}

export interface Settings {
  staleDays: number;
  stuckDays: number;
  retryDays: number;
  proposalDays: number;
  dailyGoal: number;
  waTemplate: string;
  /** Sugerencias pospuestas: id de prospecto → fecha (AAAA-MM-DD) en que vuelven a aparecer */
  snoozed: Record<string, string>;
}

export interface Profile {
  id: string;
  full_name: string;
  settings: Partial<Settings>;
  created_at: string;
  updated_at: string;
}

export interface Data {
  profiles: Profile[];
  prospects: Prospect[];
  events: CrmEvent[];
  tasks: Task[];
  activities: Activity[];
  pipeline_history: StageChange[];
}

export type Table = keyof Data;
export const TABLES: Table[] = ['profiles', 'prospects', 'events', 'tasks', 'activities', 'pipeline_history'];

export type Op =
  | { [T in Table]: { op: 'insert'; table: T; row: Data[T][number] } }[Table]
  | { [T in Table]: { op: 'update'; table: T; id: string; patch: Partial<Data[T][number]> } }[Table]
  | { op: 'delete'; table: Table; id: string };

export const emptyData = (): Data => ({ profiles: [], prospects: [], events: [], tasks: [], activities: [], pipeline_history: [] });
