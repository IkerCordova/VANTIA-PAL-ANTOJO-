const money0 = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('es-MX');

export const fmtMoney = (n: number) => money0.format(n);
export const fmtNum = (n: number) => num.format(n);
/** Para ejes y espacios chicos: $12.5 k, $1.2 M */
export function fmtMoneyShort(n: number) {
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)} M`;
  if (n >= 1e4) return `$${+(n / 1e3).toFixed(1)} k`;
  return money0.format(n);
}
/** División segura: sin datos no hay tasa */
export const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);
export const fmtPct = (r: number | null) => (r === null ? '—' : `${num.format(+(r * 100).toFixed(r < 0.1 && r > 0 ? 1 : 0))}%`);
export const plural = (n: number, one: string, many: string) => `${num.format(n)} ${n === 1 ? one : many}`;

export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const digits = (s: string) => s.replace(/\D/g, '');

/** Número internacional sin signos. Diez dígitos se toman como México (+52). */
export function intlPhone(raw: string) {
  const d = digits(raw).replace(/^00/, '');
  if (d.length === 10) return `52${d}`;
  // El 1 después del 52 ya no se usa en México y wa.me lo rechaza
  if (d.length === 13 && d.startsWith('521')) return `52${d.slice(3)}`;
  return d;
}
export const validPhone = (raw: string) => {
  const n = intlPhone(raw).length;
  return n >= 11 && n <= 15;
};
export const telHref = (raw: string) => `tel:+${intlPhone(raw)}`;
export const waHref = (raw: string, text = '') => `https://wa.me/${intlPhone(raw)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
/** Últimos diez dígitos: la misma línea aunque venga con o sin lada internacional */
export const phoneKey = (raw: string) => {
  const d = digits(raw);
  return d.length >= 10 ? d.slice(-10) : '';
};
export function fmtPhone(raw: string) {
  const k = phoneKey(raw);
  const i = intlPhone(raw);
  if (k && i === `52${k}`) return `${k.slice(0, 3)} ${k.slice(3, 6)} ${k.slice(6)}`;
  return raw;
}

/** Solo http(s): evita que un «javascript:» importado termine en un enlace */
export function webHref(raw: string) {
  const s = raw.trim();
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : '';
  } catch {
    return '';
  }
}
export function socialHref(raw: string, host: 'instagram.com' | 'facebook.com') {
  const s = raw.trim();
  if (!s) return '';
  if (s.includes('/') || s.includes('.com')) return webHref(s);
  return `https://${host}/${encodeURIComponent(s.replace(/^@/, ''))}`;
}
