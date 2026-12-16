import type { BodyZone, BookingStatus, ColorMode, Complexity, DepositStatus, QuoteStatus, SizeTier, StaffRole, StudioMediaCategory } from './types';

export const BODY_ZONE_LABEL: Record<BodyZone, string> = {
  arm: 'Brazo',
  upper_arm: 'Brazo superior',
  forearm: 'Antebrazo',
  hand: 'Mano',
  chest: 'Pecho',
  back: 'Espalda',
  leg: 'Pierna',
  thigh: 'Muslo',
  calf: 'Pantorrilla',
  neck: 'Cuello',
  ribs: 'Costillas',
  other: 'Otra zona',
};

export const SIZE_LABEL: Record<SizeTier, string> = {
  small: 'Pequeño',
  medium: 'Mediano',
  large: 'Grande',
  xlarge: 'Extra grande',
};

export const SIZE_HINT: Record<SizeTier, string> = {
  small: 'Cabe en la palma de la mano',
  medium: 'Del tamaño de una mano abierta',
  large: 'Cubre buena parte de una zona',
  xlarge: 'Manga, espalda o pieza de varias sesiones',
};

export const COMPLEXITY_LABEL: Record<Complexity, string> = {
  minimal: 'Minimalista',
  intermediate: 'Intermedia',
  detailed: 'Detallada',
  high: 'Altamente compleja',
};

export const COMPLEXITY_HINT: Record<Complexity, string> = {
  minimal: 'Línea limpia, pocos elementos',
  intermediate: 'Sombra y relleno moderados',
  detailed: 'Varios elementos, texturas y degradados',
  high: 'Composición densa, mucho color o realismo',
};

export const COLOR_LABEL: Record<ColorMode, string> = {
  black_grey: 'Black & Grey',
  blackwork: 'Blackwork',
  full_color: 'Full Color',
};

export const COLOR_HINT: Record<ColorMode, string> = {
  black_grey: 'Negro y grises, volumen por degradado',
  blackwork: 'Negro sólido, contraste y patrón',
  full_color: 'Paleta completa, saturación y luz',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Pendiente',
  awaiting_approval: 'Por aprobar',
  confirmed: 'Confirmada',
  rescheduled: 'Reprogramada',
  cancelled: 'Cancelada',
  completed: 'Realizada',
};

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  new: 'Nueva',
  reviewing: 'En revisión',
  quoted: 'Cotizada',
  accepted: 'Aceptada',
  declined: 'Rechazada',
  converted: 'Convertida en cita',
  archived: 'Archivada',
};

export const DEPOSIT_STATUS_LABEL: Record<DepositStatus, string> = {
  not_required: 'Sin depósito',
  pending: 'Depósito pendiente',
  paid: 'Depósito pagado',
  refunded: 'Depósito reembolsado',
  waived: 'Depósito exento',
};

export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: 'Dueño',
  admin: 'Administración',
  artist: 'Artista',
};

export const STUDIO_MEDIA_LABEL: Record<StudioMediaCategory, string> = {
  exterior: 'Fachada',
  reception: 'Recepción',
  station: 'Estaciones de trabajo',
  private: 'Espacios privados',
  equipment: 'Equipamiento',
  ambience: 'Ambiente',
};

export const WEEKDAY_LABEL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
