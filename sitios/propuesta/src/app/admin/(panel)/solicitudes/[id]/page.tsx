import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail, MessageCircle } from "lucide-react";
import { HORARIOS, PLAZOS, PRESUPUESTOS, TIPOS, etiquetaDe } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { normalizarUrl, urlCorta } from "@/lib/enlaces";
import { etiquetaEstado } from "@/lib/estados";
import { fechaCompleta, fechaRelativa } from "@/lib/fechas";
import { resumenEnTexto } from "@/lib/resumen";
import { enlaceWhatsApp, legible } from "@/lib/telefono";
import { primerNombre } from "@/lib/texto";
import { Copiar, EliminarNota, EliminarSolicitud, FormularioNota, ReenviarAviso, SelectorEstado } from "@/componentes/panel/interactivos";
import { exigirAdministrador } from "@/servidor/sesion";
import type { Cambio, Nota, Renglon, Solicitud } from "@/servidor/tipos";

export const metadata: Metadata = { title: "Solicitud" };

const AVISO: Record<Solicitud["aviso_estado"], string> = {
  enviado: "Aviso por correo enviado",
  pendiente: "Aviso por correo sin confirmar",
  error: "El aviso por correo falló",
  sin_configurar: "Avisos por correo sin configurar",
};

export default async function Ficha({ params }: PageProps<"/admin/solicitudes/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await exigirAdministrador();
  const [{ data: s, error }, { data: notas }, { data: historial }] = await Promise.all([
    db.from("solicitudes").select("*").eq("id", id).maybeSingle<Solicitud>(),
    db.from("notas").select("id,contenido,creado_en").eq("solicitud_id", id).order("creado_en", { ascending: false }).returns<Nota[]>(),
    db.from("historial_estados").select("id,anterior,nuevo,creado_en").eq("solicitud_id", id).order("id", { ascending: false }).returns<Cambio[]>(),
  ]);
  if (error) throw new Error(error.message);
  if (!s) notFound();
  const { data: otras } = await db.from("solicitudes").select("id,folio,creado_en,negocio").eq("correo", s.correo).neq("id", id).order("creado_en", { ascending: false }).limit(5).returns<Pick<Renglon, "id" | "folio" | "creado_en" | "negocio">[]>();

  const contacto = `${s.nombre}\n${s.negocio}\n${s.correo}\n${legible(s.whatsapp)}`;
  const saludo = `Hola ${primerNombre(s.nombre)}, somos VANTIA. Recibimos la solicitud de ${s.negocio} y nos gustaría platicar contigo sobre tu proyecto.`;
  const claves: [string, string][] = [
    ["Nicho", etiquetaDe(NICHOS, s.nicho)],
    ["Proyecto", s.tipos.map((t) => etiquetaDe(TIPOS, t)).join(", ")],
    ["Presupuesto", etiquetaDe(PRESUPUESTOS, s.presupuesto)],
    ["Fecha deseada", etiquetaDe(PLAZOS, s.plazo)],
  ];

  return (
    <>
      <Link href="/admin/solicitudes" className="inline-flex min-h-11 items-center gap-2 text-[15px] underline-offset-4 hover:underline"><ArrowLeft size={17} strokeWidth={1.75} aria-hidden /> Solicitudes</Link>
      <header className="mt-3">
        <h1 className="max-w-[18ch] break-words text-[clamp(2.1rem,6vw,3.5rem)] leading-none">{s.negocio}</h1>
        <p className="mt-4 text-gris-600"><span className="cifras">{s.folio}</span>, recibida el {fechaCompleta(s.creado_en)}</p>
        {s.posible_spam && <p className="mt-3 max-w-[60ch] text-[15px] text-alerta">Posible spam: se llenó un campo que las personas no ven. Revisa los datos antes de contestar.</p>}
      </header>

      <dl className="mt-8 grid border-y border-tinta sm:grid-cols-2 xl:grid-cols-4">
        {claves.map(([k, v]) => (
          <div key={k} className="border-gris-200 py-4 max-sm:[&+div]:border-t sm:pr-6 sm:max-xl:[&:nth-child(n+3)]:border-t xl:[&+div]:border-l xl:[&+div]:pl-6">
            <dt className="text-[15px] text-gris-500">{k}</dt><dd className="mt-0.5 text-[17px] font-medium leading-snug">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_330px] lg:gap-14">
        {/* En el teléfono, lo accionable va primero. */}
        <aside className="grid content-start gap-9 lg:order-2">
          <SelectorEstado id={s.id} estado={s.estado} />

          <section aria-label="Contacto">
            <h2 className="text-[20px]">{s.nombre}</h2>
            <ul className="mt-3 text-[16px]">
              <li className="flex items-center justify-between gap-2 border-t border-gris-200"><a className="min-w-0 truncate py-3 underline-offset-4 hover:underline" href={`mailto:${s.correo}`}>{s.correo}</a><Copiar texto={s.correo} etiqueta="Copiar correo" className="flex size-11 flex-none items-center justify-center text-gris-500 hover:text-tinta" /></li>
              <li className="flex items-center justify-between gap-2 border-t border-gris-200"><a className="cifras py-3 underline-offset-4 hover:underline" href={`tel:+${s.whatsapp}`}>{legible(s.whatsapp)}</a><Copiar texto={legible(s.whatsapp)} etiqueta="Copiar WhatsApp" className="flex size-11 flex-none items-center justify-center text-gris-500 hover:text-tinta" /></li>
              <li className="border-y border-gris-200 py-3">{s.pais_contacto}. Contactar {etiquetaDe(HORARIOS, s.horario).toLowerCase()}</li>
            </ul>
            <div className="mt-5 grid gap-2">
              <a className="boton boton-negro" target="_blank" rel="noopener" href={enlaceWhatsApp(s.whatsapp, saludo)}><MessageCircle size={18} strokeWidth={1.75} aria-hidden /> Abrir WhatsApp</a>
              <div className="grid grid-cols-2 gap-2">
                <a className="boton boton-linea boton-chico" href={`mailto:${s.correo}?subject=${encodeURIComponent(`Tu propuesta de VANTIA para ${s.negocio}`)}`}><Mail size={16} strokeWidth={1.75} aria-hidden /> Correo</a>
                <Copiar texto={contacto}>Copiar datos</Copiar>
              </div>
            </div>
          </section>

          {!!otras?.length && (
            <section>
              <h2 className="text-[20px]">Otras de este contacto</h2>
              <ul className="mt-3 text-[15px]">{otras.map((o) => <li key={o.id} className="border-t border-gris-200"><Link className="flex min-h-11 items-center justify-between gap-3 underline-offset-4 hover:underline" href={`/admin/solicitudes/${o.id}`}><span className="truncate">{o.negocio}</span><span className="flex-none text-gris-500">{fechaRelativa(o.creado_en)}</span></Link></li>)}</ul>
            </section>
          )}

          <section>
            <h2 className="text-[20px]">Notas internas</h2>
            <div className="mt-2"><FormularioNota id={s.id} /></div>
            {!!notas?.length && (
              <ul className="mt-6">
                {notas.map((n) => (
                  <li key={n.id} className="flex items-start gap-2 border-t border-gris-200 py-3">
                    <div className="min-w-0 flex-1"><p className="whitespace-pre-wrap break-words text-[15px]">{n.contenido}</p><p className="mt-1 text-[14px] text-gris-500">{fechaRelativa(n.creado_en)}</p></div>
                    <EliminarNota id={s.id} nota={n.id} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="text-[20px]">Historial</h2>
            <ol className="mt-3 text-[15px]">
              {historial?.map((h) => <li key={h.id} className="flex justify-between gap-4 border-t border-gris-200 py-2.5"><span>{h.anterior ? etiquetaEstado(h.nuevo) : "Solicitud recibida"}</span><span className="flex-none text-gris-500">{fechaRelativa(h.creado_en)}</span></li>)}
            </ol>
            <p className="mt-2 text-[15px] text-gris-600">{AVISO[s.aviso_estado]}{s.aviso_error ? `. ${s.aviso_error}` : "."}</p>
            {s.aviso_estado !== "enviado" && <ReenviarAviso id={s.id} />}
          </section>

          <EliminarSolicitud id={s.id} folio={s.folio} negocio={s.negocio} />
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[26px]">Respuestas</h2>
            <Copiar texto={`${s.negocio} (${s.folio})\n\n${resumenEnTexto(s.resumen)}`}>Copiar todo</Copiar>
          </div>
          {s.resumen.map((sec) => (
            <section key={sec.titulo} className="mt-9">
              <h3 className="border-b border-tinta pb-3 text-[19px]">{sec.titulo}</h3>
              <dl>
                {sec.renglones.map((r) => (
                  <div key={r.pregunta} className="grid gap-1 border-b border-gris-200 py-3.5 sm:grid-cols-[2fr_3fr] sm:gap-8">
                    <dt className="text-[15px] text-gris-500 sm:pt-px">{r.pregunta}</dt>
                    <dd className="min-w-0 whitespace-pre-line break-words text-[16px]">
                      {r.respuesta.length === 1 ? <Respuesta t={r.respuesta[0]!} /> : <ul className="grid gap-1">{r.respuesta.map((t) => <li key={t}><Respuesta t={t} /></li>)}</ul>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <p className="mt-6 text-[14px] text-gris-500">Aviso de privacidad aceptado: versión {s.consentimiento_version}, {fechaCompleta(s.consentimiento_en)}</p>
        </div>
      </div>
    </>
  );
}

/** Solo se vuelve enlace lo que el formulario guardó como dirección web completa. */
function Respuesta({ t }: { t: string }) {
  const url = /^https?:\/\//.test(t) ? normalizarUrl(t) : null;
  if (!url) return t;
  return <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="enlace inline-flex items-baseline gap-1 break-all">{urlCorta(url)}<ArrowUpRight size={14} className="flex-none self-center" aria-hidden /></a>;
}
