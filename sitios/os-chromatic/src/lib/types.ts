/**
 * Modelo de dominio compartido por el sitio, el panel y la base de datos.
 * Los nombres de columnas coinciden con supabase/migrations/0001_schema.sql.
 */

export const BODY_ZONES = ['arm', 'upper_arm', 'forearm', 'hand', 'chest', 'back', 'ribs', 'neck', 'thigh', 'calf', 'leg', 'other'] as const;
export type BodyZone = (typeof BODY_ZONES)[number];

export const SIZE_TIERS = ['small', 'medium', 'large', 'xlarge'] as const;
export type SizeTier = (typeof SIZE_TIERS)[number];

export const COMPLEXITIES = ['minimal', 'intermediate', 'detailed', 'high'] as const;
export type Complexity = (typeof COMPLEXITIES)[number];

export const COLOR_MODES = ['black_grey', 'blackwork', 'full_color'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

export const BOOKING_STATUSES = ['pending', 'awaiting_approval', 'confirmed', 'rescheduled', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
/** Estados que ocupan el horario en la agenda. */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ['pending', 'awaiting_approval', 'confirmed', 'rescheduled'];

export const QUOTE_STATUSES = ['new', 'reviewing', 'quoted', 'accepted', 'declined', 'converted', 'archived'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const DEPOSIT_STATUSES = ['not_required', 'pending', 'paid', 'refunded', 'waived'] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

export const STAFF_ROLES = ['owner', 'admin', 'artist'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const STUDIO_MEDIA_CATEGORIES = ['exterior', 'reception', 'station', 'private', 'equipment', 'ambience'] as const;
export type StudioMediaCategory = (typeof STUDIO_MEDIA_CATEGORIES)[number];

/** Imagen almacenada: ruta relativa (/fotos/… en public o ruta del bucket public-media). */
export interface MediaRef {
  path: string;
  width: number;
  height: number;
  alt: string;
  /** Color dominante para el marcador mientras carga. */
  color?: string | null;
  /** Foto tomada de una captura de redes: baja resolución, reemplazar por el original. */
  provisional?: boolean;
}

export interface WeeklyHours {
  /** 0 = domingo … 6 = sábado. Horas "HH:MM" en la zona horaria de la sede. */
  weekday: number;
  open: string;
  close: string;
}

export interface StudioSettings {
  brand_name: string;
  studio_name: string | null;
  tagline: string;
  description: string;
  email: string | null;
  phone: string | null;
  /** Solo dígitos con lada de país, p. ej. 523110000000. */
  whatsapp: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  facebook_url: string | null;
  threads_url: string | null;
  currency: string;
  /** Reservas */
  booking_enabled: boolean;
  deposit_required: boolean;
  deposit_type: 'fixed' | 'percent';
  deposit_amount: number | null;
  min_notice_hours: number;
  max_advance_days: number;
  slot_interval_minutes: number;
  buffer_minutes: number;
  pending_hold_minutes: number;
  reminder_hours: number[];
  /** El horario de la agenda ya fue confirmado por el estudio. */
  schedule_confirmed: boolean;
  cancellation_policy: string | null;
  payment_methods: string | null;
  touch_up_policy: string | null;
  /** Cotizador */
  quotes_enabled: boolean;
  show_estimates: boolean;
  /** Destinatario de avisos internos. */
  notify_email: string | null;
  /** Medio de portada (opcional). */
  hero_media: MediaRef | null;
  hero_video_url: string | null;
  /** true mientras falten datos: los marca como "Por confirmar". */
  show_pending: boolean;
}

export interface Location {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  address: string | null;
  maps_url: string | null;
  lat: number | null;
  lng: number | null;
  timezone: string;
  phone: string | null;
  hours: WeeklyHours[] | null;
  is_active: boolean;
  sort: number;
}

export interface SocialLinks {
  instagram?: string | null;
  tiktok?: string | null;
  facebook?: string | null;
  threads?: string | null;
}

export interface Artist {
  id: string;
  slug: string;
  name: string;
  artistic_name: string;
  specialty: string;
  bio: string[];
  years_experience: number | null;
  style_ids: string[];
  location_ids: string[];
  availability_note: string | null;
  portrait: MediaRef | null;
  socials: SocialLinks;
  /** Manifiesto propio (frase corta). Si falta, el perfil muestra el del estudio. */
  manifesto: string | null;
  /** Marcas que lo patrocinan (su "Pro team"). */
  sponsors: string[];
  accepts_bookings: boolean;
  is_active: boolean;
  sort: number;
}

export interface TattooStyle {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  characteristics: string[];
  /** 1 a 5 */
  detail_level: number;
  /** El estudio trabaja este estilo. Los demás quedan en el catálogo pero no se muestran. */
  is_offered: boolean;
  sort: number;
}

export interface Work {
  id: string;
  slug: string;
  title: string;
  artist_id: string;
  style_ids: string[];
  color_mode: ColorMode | null;
  body_zone: BodyZone | null;
  description: string | null;
  session_hours: number | null;
  sessions: number | null;
  image: MediaRef;
  extra_images: MediaRef[];
  is_featured: boolean;
  is_healed: boolean;
  is_published: boolean;
  sort: number;
}

export interface StudioMedia {
  id: string;
  category: StudioMediaCategory;
  caption: string | null;
  image: MediaRef;
  sort: number;
}

export interface Review {
  id: string;
  client_name: string;
  body: string;
  rating: number;
  artist_id: string | null;
  image: MediaRef | null;
  source: 'google' | 'direct';
  source_url: string | null;
  published_at: string;
}

export type FaqKey = 'deposit' | 'payment_methods' | 'reschedule';

export interface Faq {
  id: string;
  /** Respuesta que se arma con los datos de Ajustes (depósito, pagos, cambios de cita). */
  key?: FaqKey | null;
  question: string;
  /** null: respuesta pendiente del estudio. */
  answer: string | null;
  sort: number;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  description: string;
  duration_minutes: number;
  /** Depósito específico del servicio (si es null se usa el general). */
  deposit_amount: number | null;
  requires_deposit: boolean;
  is_active: boolean;
  sort: number;
}

export interface ArtistSchedule {
  id: string;
  artist_id: string;
  location_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface TimeOff {
  id: string;
  artist_id: string | null;
  location_id: string | null;
  starts_at: string;
  ends_at: string;
  reason: string | null;
}

/** Contenido público completo que consume el sitio. */
export interface SiteContent {
  settings: StudioSettings;
  locations: Location[];
  artists: Artist[];
  styles: TattooStyle[];
  works: Work[];
  studioMedia: StudioMedia[];
  reviews: Review[];
  faqs: Faq[];
  services: Service[];
  pricingConfigured: boolean;
}
