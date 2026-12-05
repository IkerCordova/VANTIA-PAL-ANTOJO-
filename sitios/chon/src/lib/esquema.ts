import { CATEGORIAS } from '@/content/menu';
import { RESTAURANTE } from '@/content/restaurante';

/**
 * Datos estructurados schema.org (Restaurant + Menu) para buscadores.
 * Solo incluye lo confirmado: nombre, carta y precios. Dirección, teléfono y horarios
 * se agregan solos cuando se capturan en restaurante.ts.
 */
export function esquemaRestaurante() {
  const s = RESTAURANTE.sucursales[0];
  const menu = {
    '@type': 'Menu',
    name: RESTAURANTE.edicionCarta,
    inLanguage: 'es-MX',
    hasMenuSection: CATEGORIAS.map((c) => ({
      '@type': 'MenuSection',
      name: c.nombre,
      hasMenuItem: c.platillos.map((p) => ({
        '@type': 'MenuItem',
        name: p.nombre,
        ...(p.descripcion ? { description: p.descripcion } : {}),
        offers: (p.variantes?.opciones ?? [{ nombre: p.nombre, precio: p.precio }])
          .filter((o) => typeof o.precio === 'number')
          .map((o) => ({
            '@type': 'Offer',
            name: 'detalle' in o && o.detalle ? `${o.nombre} · ${o.detalle}` : o.nombre,
            price: (o.precio as number).toFixed(2),
            priceCurrency: 'MXN',
          })),
      })),
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: RESTAURANTE.nombre,
    servesCuisine: ['Mariscos', 'Mexicana'],
    ...(RESTAURANTE.url ? { url: RESTAURANTE.url } : {}),
    ...(RESTAURANTE.contacto.telefono ? { telephone: RESTAURANTE.contacto.telefono } : {}),
    ...(s?.direccion
      ? { address: { '@type': 'PostalAddress', streetAddress: s.direccion, addressLocality: s.ciudad ?? undefined, addressCountry: 'MX' } }
      : {}),
    ...(s?.coordenadas ? { geo: { '@type': 'GeoCoordinates', latitude: s.coordenadas.lat, longitude: s.coordenadas.lng } } : {}),
    acceptsReservations: RESTAURANTE.reservaciones.habilitadas ?? undefined,
    hasMenu: menu,
  };
}
