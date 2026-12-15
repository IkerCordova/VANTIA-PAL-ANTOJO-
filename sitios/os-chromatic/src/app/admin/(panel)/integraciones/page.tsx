import type { Metadata } from 'next';
import { disconnectGoogle } from '@/app/actions/admin/studio';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead } from '@/components/admin/fields';
import { SITE_URL, TURNSTILE_SITE_KEY } from '@/lib/env';
import { googleConfigured, googleConnection } from '@/lib/server/google';
import { stripeConfigured } from '@/lib/server/stripe';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Integraciones' };

const GOOGLE_MSG: Record<string, string> = {
  ok: 'Google Calendar conectado. Las citas confirmadas se agregan a ese calendario.',
  cancelado: 'Se canceló la autorización en Google.',
  'estado-invalido': 'La autorización expiró o no coincide. Intenta de nuevo.',
  'sin-permiso': 'Solo el dueño o administración pueden conectar Google.',
  'sin-config': 'Faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en el servidor.',
  error: 'Google no devolvió un permiso válido. Intenta de nuevo.',
};

function Row({ name, ok, status, children }: { name: string; ok: boolean; status: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-8 lg:grid-cols-[16rem_1fr]">
      <div className="flex items-start justify-between gap-4 lg:block">
        <h2 className="font-display text-2xl">{name}</h2>
        <div className="lg:mt-3">
          <Badge tone={ok ? 'solid' : 'dashed'}>{status}</Badge>
        </div>
      </div>
      <div className="grid gap-3 text-sm leading-relaxed text-bone-2">{children}</div>
    </section>
  );
}

const Code = ({ children }: { children: React.ReactNode }) => <code className="break-all border border-line bg-ink-2 px-2 py-1 font-mono text-xs text-bone">{children}</code>;

export default async function IntegrationsAdmin({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const [{ google }, { db }] = await Promise.all([searchParams, requireRole(['owner', 'admin'])]);
  const [{ data: s }, { data: priv }, conn] = await Promise.all([db.from('settings').select('whatsapp').eq('id', 1).single(), db.from('settings_private').select('notify_email').eq('id', 1).maybeSingle(), googleConnection()]);
  const email = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  const stripe = stripeConfigured();
  const turnstile = Boolean(TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
  const cron = Boolean(process.env.CRON_SECRET);
  const https = SITE_URL.startsWith('https://');

  return (
    <>
      <PageHead title="Integraciones" description="Servicios externos del sitio. Las claves se configuran como variables de entorno en el hosting (nunca en este panel); aquí ves su estado." />
      {google && GOOGLE_MSG[google] && (
        <p role="status" className="mb-8 border border-line p-4 text-sm">
          {GOOGLE_MSG[google]}
        </p>
      )}
      <div className="border-t border-line">
        <Row name="Correo" ok={email} status={email ? 'Activo' : 'Sin configurar'}>
          <p>Confirmaciones, cambios de cita, recordatorios y avisos al estudio. Se envían con Resend desde un dominio verificado.</p>
          {!email && (
            <p>
              Agrega <Code>RESEND_API_KEY</Code> y <Code>EMAIL_FROM</Code>. Mientras tanto, el sitio guarda todo y lo ves aquí, pero nadie recibe correo.
            </p>
          )}
          <p className="text-ash">Avisos internos a: {priv?.notify_email ?? 'sin correo (Ajustes → Avisos internos)'}</p>
        </Row>

        <Row name="Google Calendar" ok={Boolean(conn)} status={conn ? 'Conectado' : googleConfigured() ? 'Sin conectar' : 'Sin configurar'}>
          <p>Cada cita confirmada o reprogramada se crea en el calendario del estudio; las canceladas se borran.</p>
          {conn ? (
            <>
              <p>Cuenta: {conn.account_email ?? 'cuenta de Google'} · calendario {conn.calendar_id ?? 'primary'}</p>
              <ActionForm action={disconnectGoogle} submit="Desconectar" variant="line" inline confirm="¿Desconectar Google Calendar? Las citas ya creadas se quedan en el calendario." />
            </>
          ) : googleConfigured() ? (
            <p>
              <a href="/api/google/conectar" className="btn btn-solid">
                Conectar con Google
              </a>
            </p>
          ) : (
            <p>
              Crea un cliente OAuth (aplicación web) en Google Cloud con la API de Calendar, agrega <Code>GOOGLE_CLIENT_ID</Code> y <Code>GOOGLE_CLIENT_SECRET</Code> y registra este URI de redirección: <Code>{SITE_URL}/api/google/callback</Code>
            </p>
          )}
        </Row>

        <Row name="Pagos (Stripe)" ok={stripe} status={stripe ? 'Activo' : 'Sin configurar'}>
          <p>Cobro del depósito en línea cuando un servicio lo requiere. Sin Stripe, la cita queda “en revisión” y el estudio coordina el pago.</p>
          <p>
            Webhook: <Code>{SITE_URL}/api/stripe/webhook</Code> con los eventos <Code>checkout.session.completed</Code> y <Code>checkout.session.async_payment_succeeded</Code>. Variables: <Code>STRIPE_SECRET_KEY</Code>, <Code>STRIPE_WEBHOOK_SECRET</Code>.
          </p>
        </Row>

        <Row name="WhatsApp" ok={Boolean(s?.whatsapp)} status={s?.whatsapp ? 'Activo' : 'Sin número'}>
          <p>Los botones abren una conversación con el resumen de la cotización o la cita ya escrito. No requiere API: usa el número de Ajustes.</p>
        </Row>

        <Row name="Recordatorios" ok={cron} status={cron ? 'Activo' : 'Sin configurar'}>
          <p>
            Una tarea programada llama a <Code>/api/cron/recordatorios</Code> con <Code>Authorization: Bearer CRON_SECRET</Code>: libera apartados vencidos y envía recordatorios según Ajustes.
          </p>
          <p className="text-ash">En Vercel Hobby las tareas solo pueden correr una vez al día; para recordatorios exactos usa un plan Pro o un servicio externo que llame a la ruta cada hora.</p>
        </Row>

        <Row name="Protección anti-spam" ok={turnstile} status={turnstile ? 'Turnstile activo' : 'Básica'}>
          <p>Todos los formularios tienen límite por IP anonimizada, campo trampa y tiempo mínimo. Con Cloudflare Turnstile se agrega un reto invisible.</p>
          {!turnstile && (
            <p>
              Variables: <Code>NEXT_PUBLIC_TURNSTILE_SITE_KEY</Code> y <Code>TURNSTILE_SECRET_KEY</Code>.
            </p>
          )}
        </Row>

        <Row name="Dominio" ok={https} status={https ? 'HTTPS' : 'Local'}>
          <p>
            Dirección pública: <Code>{SITE_URL}</Code>. Se usa en enlaces de correos, sitemap y vistas previas en redes (<Code>NEXT_PUBLIC_SITE_URL</Code>).
          </p>
        </Row>
      </div>
    </>
  );
}
