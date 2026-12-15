import type { StudioSettings } from './types';

/** Enlace de WhatsApp con mensaje prellenado. null si el estudio no tiene número. */
export function whatsappLink(s: Pick<StudioSettings, 'whatsapp'>, text?: string): string | null {
  if (!s.whatsapp) return null;
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${s.whatsapp}${q}`;
}

/** Mensaje directo de Instagram (ig.me) a partir de la URL del perfil. */
export function instagramDm(url: string | null): string | null {
  const user = url?.match(/instagram\.com\/([^/?#]+)/i)?.[1];
  return user ? `https://ig.me/m/${user}` : null;
}

export function instagramHandle(url: string | null): string | null {
  const user = url?.match(/instagram\.com\/([^/?#]+)/i)?.[1];
  return user ? `@${user}` : null;
}

export function formatPhone(digits: string): string {
  const local = digits.replace(/^52/, '');
  return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : digits;
}

export function socialList(s: StudioSettings) {
  return [
    s.instagram_url && { label: 'Instagram', icon: 'instagram' as const, href: s.instagram_url },
    s.tiktok_url && { label: 'TikTok', icon: 'tiktok' as const, href: s.tiktok_url },
    s.threads_url && { label: 'Threads', icon: 'threads' as const, href: s.threads_url },
    s.facebook_url && { label: 'Facebook', icon: 'facebook' as const, href: s.facebook_url },
  ].filter(Boolean) as { label: string; icon: 'instagram' | 'tiktok' | 'threads' | 'facebook'; href: string }[];
}
