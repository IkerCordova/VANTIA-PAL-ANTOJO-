import "server-only";

/**
 * Configuración del servidor. Ninguna de estas variables lleva NEXT_PUBLIC_:
 * el navegador nunca habla con Supabase ni recibe llaves, ni siquiera la pública.
 * Se aceptan también los nombres que crea la integración de Supabase en Vercel.
 */
const e = process.env;

export const SUPABASE = {
  url: e.SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL || "",
  /** Respeta las políticas RLS. La usa el panel junto con la sesión del administrador. */
  publica: e.SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || e.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  /** Solo para guardar solicitudes y registrar avisos. */
  secreta: e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY || "",
};
export const hayPanel = () => !!(SUPABASE.url && SUPABASE.publica);
export const hayGuardado = () => !!(SUPABASE.url && SUPABASE.secreta);

export const CORREO = {
  llave: e.RESEND_API_KEY || "",
  remitente: e.AVISOS_REMITENTE || "",
  api: e.RESEND_API_URL || "https://api.resend.com",
};
export const hayCorreo = () => !!(CORREO.llave && CORREO.remitente);

/** Dirección pública del sitio, para los enlaces de los correos. */
export const SITIO = (
  e.SITIO_URL || (e.VERCEL_PROJECT_PRODUCTION_URL ? `https://${e.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

/** Cookies de sesión: fuera del alcance de JavaScript y solo por HTTPS en producción. */
export const GALLETA_SESION = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure: SITIO.startsWith("https://"),
} as const;
