import { CATEGORIAS, EXTRAS, SALSAS } from '@/content/menu';
import type { Categoria, Platillo } from '@/content/tipos';

export interface PlatilloEnCarta extends Platillo {
  categoriaId: string;
  categoriaNombre: string;
  categoriaNota?: string;
  tono: Categoria['tono'];
}

export const PLATILLOS: PlatilloEnCarta[] = CATEGORIAS.flatMap((c) =>
  c.platillos.map((p) => ({
    ...p,
    categoriaId: c.id,
    categoriaNombre: c.nombre,
    categoriaNota: c.nota,
    tono: c.tono,
  })),
);

export const POR_ID = new Map(PLATILLOS.map((p) => [p.id, p]));

/** Los platillos que la carta impresa marca con flama. */
export const DESTACADOS = PLATILLOS.filter((p) => p.destacado);

export function precioMinimo(p: Platillo): number | undefined {
  if (p.variantes?.opciones.length) return Math.min(...p.variantes.opciones.map((o) => o.precio));
  return p.precio;
}

export function tieneVariosPrecios(p: Platillo): boolean {
  return new Set(p.variantes?.opciones.map((o) => o.precio)).size > 1;
}

const fmt = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
export const precio = (n: number) => `$${fmt.format(n)}`;

/** Texto corto para listas: "$235" o "desde $45". */
export function etiquetaPrecio(p: Platillo): string {
  const min = precioMinimo(p);
  if (min === undefined) return '';
  return tieneVariosPrecios(p) ? `desde ${precio(min)}` : precio(min);
}

const cat = (id: string) => CATEGORIAS.find((c) => c.id === id);

/** Cifras reales, calculadas a partir de la carta. */
export const CIFRAS = {
  platillos: PLATILLOS.length,
  destacados: DESTACADOS.length,
  salsas: SALSAS.length,
  extras: EXTRAS.length,
  // Secciones de la carta, incluida la de extras.
  categorias: CATEGORIAS.length + 1,
  botanas: cat('botana-de-camaron')?.platillos.filter((p) => p.presentacion).length ?? 0,
  aguachiles: cat('aguachiles')?.platillos[0]?.elecciones?.[0]?.opciones.length ?? 0,
};

const ACENTOS = new RegExp('[\\u0300-\\u036f]', 'g');
const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(ACENTOS, '');

/** Búsqueda sin acentos en nombre, descripción, ingredientes y opciones. */
export function buscar(q: string): PlatilloEnCarta[] {
  const t = normalizar(q.trim());
  if (!t) return [];
  const terms = t.split(/\s+/);
  return PLATILLOS.filter((p) => {
    const texto = normalizar(
      [
        p.nombre,
        p.descripcion,
        p.categoriaNombre,
        p.grupo,
        ...(p.ingredientes ?? []),
        ...(p.incluye ?? []),
        ...(p.variantes?.opciones.map((o) => `${o.nombre} ${o.detalle ?? ''}`) ?? []),
        ...(p.elecciones?.flatMap((e) => e.opciones) ?? []),
      ]
        .filter(Boolean)
        .join(' '),
    );
    return terms.every((x) => texto.includes(x));
  });
}

/** Palabras del anillo tipográfico: ingredientes, lo que incluye, opciones y salsas de la carta. */
export function textoAnillo(p: Platillo): string[] {
  if (p.ingredientes && p.ingredientes.length > 1) return p.ingredientes;
  if (p.incluye?.length) return p.incluye;
  const palabras = [
    ...(p.ingredientes ?? []),
    ...new Set(p.variantes?.opciones.map((o) => o.nombre) ?? []),
    ...(p.elecciones?.flatMap((e) => e.opciones) ?? []),
    ...(p.salsas ? SALSAS.slice(0, 6) : []),
  ];
  return palabras.length > 1 ? palabras : [p.nombre, ...(p.presentacion ? [p.presentacion] : [])];
}
