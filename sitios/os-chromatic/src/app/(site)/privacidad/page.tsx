import type { Metadata } from 'next';
import { PageIntro } from '@/components/site/PageIntro';
import { Pending } from '@/components/ui/Pending';
import { getContent } from '@/lib/data/content';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({ title: 'Aviso de privacidad', description: 'Cómo Os Chromatic trata los datos personales que recibe en su sitio.', path: '/privacidad' });

/** Aviso de privacidad integral (LFPDPPP). Describe exactamente lo que recaba el sitio. Revisar con asesoría legal. */
export default async function PrivacyPage() {
  const { settings: s, artists } = await getContent();
  const responsable = artists[0]?.name ?? s.brand_name;
  return (
    <>
      <PageIntro label="Legal" title={<>Aviso de <span className="display-italic">privacidad</span></>} />
      <article className="wrap max-w-3xl space-y-10 pb-28 text-lg leading-relaxed text-bone-2 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-4xl [&_h2]:text-bone [&_p+p]:mt-4">
        <section>
          <h2>Responsable</h2>
          <p>
            {responsable}, bajo el nombre comercial {s.brand_name}
            {s.studio_name ? ` (${s.studio_name} Custom Tattoos)` : ''}, es responsable del tratamiento de los datos personales que proporcionas en este sitio.
          </p>
          {s.email ? <p>Contacto para temas de privacidad: {s.email}.</p> : <Pending show={s.show_pending} className="mt-3">Domicilio y correo para privacidad por confirmar</Pending>}
        </section>
        <section>
          <h2>Datos que recabamos</h2>
          <p>Nombre, correo electrónico, teléfono y, si lo compartes, tu usuario de Instagram. Los detalles de la pieza que deseas (estilo, zona del cuerpo, tamaño, color, fechas, presupuesto, descripción) y las imágenes de referencia que subas. No recabamos datos financieros: si el estudio pide un depósito, el pago lo procesa directamente la pasarela de pago.</p>
          <p>La zona del cuerpo y las referencias pueden considerarse información sensible; solo se usan para diseñar y cotizar tu tatuaje.</p>
        </section>
        <section>
          <h2>Para qué los usamos</h2>
          <p>Para responder tus mensajes, revisar y cotizar tu solicitud, agendar y confirmar tus citas, enviarte recordatorios y darte seguimiento durante la cicatrización. No vendemos ni compartimos tus datos con terceros para fines publicitarios.</p>
        </section>
        <section>
          <h2>Quién los procesa</h2>
          <p>Para operar el sitio usamos proveedores que tratan datos por cuenta del estudio: base de datos y almacenamiento (Supabase), envío de correos (Resend), pagos (Stripe, solo si se cobra depósito) y, si el estudio lo activa, Google Calendar para su agenda.</p>
        </section>
        <section>
          <h2>Tus derechos ARCO</h2>
          <p>Puedes acceder, rectificar, cancelar u oponerte al tratamiento de tus datos, o revocar tu consentimiento, escribiendo al estudio por los canales de contacto e indicando tu nombre, tu folio (si tienes uno) y lo que solicitas. Te responderemos en un plazo máximo de 20 días hábiles.</p>
        </section>
        <section>
          <h2>Seguridad y conservación</h2>
          <p>Las referencias se guardan en almacenamiento privado al que solo accede el equipo del estudio. Las direcciones IP no se guardan en claro: solo una huella cifrada para prevenir abuso de los formularios. Conservamos tus datos mientras sea necesario para atenderte y cumplir obligaciones legales.</p>
        </section>
        <section>
          <h2>Cambios</h2>
          <p>Cualquier cambio a este aviso se publicará en esta página.</p>
        </section>
      </article>
    </>
  );
}
