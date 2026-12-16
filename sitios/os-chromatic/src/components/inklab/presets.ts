import type { ColorMode } from '@/lib/types';

/**
 * Ink Lab: paletas, texturas y composiciones. Los acentos salen solo de la paleta de marca
 * (magenta, violeta eléctrico, naranja quemado, carmesí) más hueso y grises de tinta.
 */

export const PALETTES = {
  chromatic: {
    name: 'Chromatic',
    colors: ['#6a2fe0', '#d4207a', '#dc5a1c'],
    color: 'full_color',
  },
  brasa: {
    name: 'Brasa',
    colors: ['#5a0a1c', '#a3122f', '#dc5a1c'],
    color: 'full_color',
  },
  ultravioleta: {
    name: 'Ultravioleta',
    colors: ['#1d0c4a', '#6a2fe0', '#d4207a'],
    color: 'full_color',
  },
  grises: {
    name: 'Black & grey',
    colors: ['#121212', '#5d5b58', '#e9e5de'],
    color: 'black_grey',
  },
  tinta: {
    name: 'Tinta negra',
    colors: ['#050505', '#1e1d1c', '#f0ede7'],
    color: 'blackwork',
  },
} as const satisfies Record<string, { name: string; colors: readonly [string, string, string]; color: ColorMode }>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

export const TEXTURES = {
  liquida: {
    name: 'Líquida',
    hint: 'Pigmento húmedo, brillo y flujo.',
    mode: 0,
  },
  granulada: {
    name: 'Granulada',
    hint: 'Puntillismo: la luz se vuelve punto.',
    mode: 1,
  },
  filamentos: {
    name: 'Filamentos',
    hint: 'Líneas de contorno que siguen la forma.',
    mode: 2,
  },
  sombra: { name: 'Sombra', hint: 'Negro diluido, humo y degradado.', mode: 3 },
} as const;
export type TextureId = keyof typeof TEXTURES;
export const TEXTURE_IDS = Object.keys(TEXTURES) as TextureId[];

export type LabSettings = {
  palette: PaletteId;
  texture: TextureId;
  /** Ángulo de la luz, en grados (0 = desde la derecha). */
  angle: number;
  /** Intensidad de la luz, 0.2 a 1.5. */
  light: number;
  /** Turbulencia de la forma, 0 a 1. */
  turbulence: number;
  /** Escala del ruido: más alto = más detalle. */
  freq: number;
  /** Simetría en espejo (ornamental). */
  sym: 0 | 1;
  bloom: number;
};

/** Composición inspirada en cada estilo que trabaja el estudio (por slug del estilo). */
export const COMPOSITIONS: Record<string, LabSettings & { idea: string }> = {
  neotradicional: {
    idea: 'Volumen ilustrado y paleta profunda: el pigmento fluye y se apila en capas.',
    palette: 'chromatic',
    texture: 'liquida',
    angle: 125,
    light: 1,
    turbulence: 0.5,
    freq: 1.35,
    sym: 0,
    bloom: 0.9,
  },
  'new-school': {
    idea: 'Exageración y saturación: la forma se deforma más y el color se enciende.',
    palette: 'ultravioleta',
    texture: 'liquida',
    angle: 60,
    light: 1.25,
    turbulence: 0.85,
    freq: 2.1,
    sym: 0,
    bloom: 1.3,
  },
  blackwork: {
    idea: 'Negro sólido y contraste: la luz se vuelve trama de puntos.',
    palette: 'tinta',
    texture: 'granulada',
    angle: 150,
    light: 1.1,
    turbulence: 0.4,
    freq: 1.6,
    sym: 0,
    bloom: 0.35,
  },
  'black-and-grey': {
    idea: 'Negro diluido y atmósfera: degradados suaves, como humo sobre la piel.',
    palette: 'grises',
    texture: 'sombra',
    angle: 110,
    light: 0.95,
    turbulence: 0.35,
    freq: 1.1,
    sym: 0,
    bloom: 0.45,
  },
  ornamental: {
    idea: 'Simetría y filigrana: líneas que se reflejan en el eje del cuerpo.',
    palette: 'brasa',
    texture: 'filamentos',
    angle: 95,
    light: 1.05,
    turbulence: 0.55,
    freq: 1.8,
    sym: 1,
    bloom: 0.8,
  },
};

export const DEFAULT_COMPOSITION = 'neotradicional';

export function compositionSettings(slug: string | null | undefined): LabSettings {
  const { idea: _idea, ...rest } = COMPOSITIONS[slug ?? ''] ?? COMPOSITIONS[DEFAULT_COMPOSITION];
  return rest;
}
