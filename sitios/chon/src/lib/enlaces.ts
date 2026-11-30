import { RESTAURANTE } from '@/content/restaurante';
import type { Sucursal } from '@/content/tipos';

const soloDigitos = (s: string) => s.replace(/\D/g, '');

export function enlaceWhatsApp(numero: string, mensaje: string) {
  return `https://wa.me/${soloDigitos(numero)}?text=${encodeURIComponent(mensaje)}`;
}

/** WhatsApp para pedidos: solo si hay número y el restaurante confirmó que toma pedidos así. */
export function whatsappPedidos(): string | null {
  const n = RESTAURANTE.contacto.whatsapp;
  return n && RESTAURANTE.pedidosPorWhatsApp ? n : null;
}

export function whatsappDeSucursal(s?: Sucursal | null): string | null {
  return s?.whatsapp || RESTAURANTE.contacto.whatsapp || null;
}

export function enlaceMaps(s: Sucursal): string | null {
  if (s.mapsUrl) return s.mapsUrl;
  if (s.coordenadas) {
    return `https://www.google.com/maps/search/?api=1&query=${s.coordenadas.lat},${s.coordenadas.lng}`;
  }
  if (s.direccion) {
    const q = [RESTAURANTE.nombre, s.direccion, s.ciudad].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }
  return null;
}

export const enlaceTel = (t: string) => `tel:${t.replace(/[^\d+]/g, '')}`;
