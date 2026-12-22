import type { Metadata } from "next";
import Link from "next/link";
import { Firma } from "@/componentes/marca/Logo";
import { MARCA, PRIVACIDAD as P } from "@/contenido/marca";
import { enlaceWhatsApp, legible } from "@/lib/telefono";

export const metadata: Metadata = { title: "Aviso de privacidad" };

export default function Privacidad() {
  const contacto = P.correo ? (
    <a className="enlace" href={`mailto:${P.correo}`}>{P.correo}</a>
  ) : (
    <a className="enlace" href={enlaceWhatsApp(MARCA.whatsapp)} target="_blank" rel="noopener">WhatsApp {legible(MARCA.whatsapp)}</a>
  );
  const secciones: [string, React.ReactNode][] = [
    ["Quién es responsable de tus datos", <>{P.responsable}{P.domicilio && `, con domicilio en ${P.domicilio},`} es responsable del uso y la protección de los datos personales que compartes en este sitio. Contacto: {contacto}.</>],
    ["Qué datos pedimos", "Tu nombre, el nombre de tu negocio, correo electrónico, número de WhatsApp, país, ciudad y horario de contacto, además de la información que nos cuentes sobre tu negocio y tu proyecto. No pedimos datos sensibles; te pedimos no incluirlos en tus respuestas."],
    ["Para qué los usamos", "Para analizar tu solicitud, preparar tu propuesta y contactarte por correo, llamada o WhatsApp para darle seguimiento. No los vendemos ni los usamos para fines distintos sin pedirte permiso."],
    ["Con quién se comparten", "Los guardamos con proveedores de tecnología que nos prestan el servicio de hospedaje del sitio, base de datos y envío de correos. Solo pueden usarlos para prestarnos ese servicio."],
    ["Qué se guarda en tu navegador", "Mientras contestas, tus respuestas se guardan en tu propio dispositivo para que no las pierdas. Se borran cuando envías la solicitud o después de 7 días. No usamos cookies de publicidad ni de rastreo."],
    ["Cuáles son tus derechos", <>Puedes pedirnos acceder a tus datos, corregirlos, eliminarlos u oponerte a su uso, y retirar tu consentimiento en cualquier momento. Escríbenos a {contacto} con tu nombre y tu petición.</>],
    ["Cambios a este aviso", "Si cambiamos este aviso, publicaremos la nueva versión en esta página."],
  ];
  return (
    <main className="mx-auto max-w-[680px] px-5 pb-20 pt-7 sm:px-8 lg:pt-12">
      <Link href="/" aria-label="VANTIA, ir al inicio"><Firma /></Link>
      <h1 className="mt-16 text-[clamp(2.2rem,8vw,3.4rem)] leading-none">Aviso de privacidad</h1>
      <p className="mt-4 text-gris-500">Actualizado en {P.actualizado}</p>
      {secciones.map(([t, c]) => (
        <section key={t} className="mt-10"><h2 className="text-[22px]">{t}</h2><p className="mt-2.5 text-[17px] leading-[1.65] text-gris-600">{c}</p></section>
      ))}
      <Link href="/" className="boton boton-negro mt-14">Volver al inicio</Link>
    </main>
  );
}
