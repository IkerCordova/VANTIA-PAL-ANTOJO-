/** "tunegocio.com" → "https://tunegocio.com/". Null si no es una dirección web. */
export function normalizarUrl(texto: string): string | null {
  const t = texto.trim();
  if (!t || /\s/.test(t) || t.length > 500) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[\w.-]+\.[a-z]{2,}:\d+/i.test(t) ? t : `https://${t}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password || !/\.[a-z0-9-]{2,}$/i.test(u.hostname)) return null;
    return u.href;
  } catch {
    return null;
  }
}

/** "https://www.tunegocio.com/" → "tunegocio.com" */
export function urlCorta(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}
