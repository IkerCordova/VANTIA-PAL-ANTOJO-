import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MARCA } from "@/contenido/marca";
import { PRESUPUESTOS, etiquetaDe } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { ESTADOS } from "@/lib/estados";
import { Barras } from "@/componentes/panel/Barras";
import { PorSemana } from "@/componentes/panel/graficas";
import { Encabezado, IndicadorEstado, Vacio } from "@/componentes/panel/piezas";
import { TablaSolicitudes } from "@/componentes/panel/TablaSolicitudes";
import { COLUMNAS_RENGLON } from "@/servidor/consultas";
import { exigirAdministrador } from "@/servidor/sesion";
import type { Metricas, Renglon } from "@/servidor/tipos";

export const metadata: Metadata = { title: "Resumen" };

const porciento = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "0%");

export default async function Resumen() {
  const { db } = await exigirAdministrador();
  const [{ data: metricas, error }, { data: recientes, error: e2 }] = await Promise.all([
    db.rpc("metricas_panel", { zona: MARCA.zonaHoraria }),
    db.from("solicitudes").select(COLUMNAS_RENGLON).order("creado_en", { ascending: false }).limit(5),
  ]);
  if (error || e2) throw new Error((error ?? e2)!.message);
  const x = metricas as Metricas;
  const de = (...e: (keyof Metricas["estados"])[]) => e.reduce((n, k) => n + (x.estados[k] ?? 0), 0);

  if (!x.total) {
    return (
      <>
        <Encabezado titulo="Resumen" />
        <div className="mt-9">
          <Vacio titulo="Aquí verás tu primera solicitud">
            <p>Comparte el enlace del formulario por WhatsApp. En cuanto alguien lo envíe, aparecerá en esta página.</p>
            <Link href="/" target="_blank" className="boton boton-negro mt-7">Abrir el formulario</Link>
          </Vacio>
        </div>
      </>
    );
  }

  const ordenadas = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const cifras = [
    { t: "Nuevas", n: de("nueva"), d: "Sin revisar", a: "/admin/solicitudes?estado=nueva" },
    { t: "En revisión", n: de("en_analisis", "propuesta_en_preparacion"), d: "En análisis o en preparación", a: "/admin/solicitudes?estado=en_revision" },
    { t: "Propuestas enviadas", n: x.enviadas, d: "Desde el inicio", a: "/admin/solicitudes?estado=con_propuesta" },
    { t: "Proyectos aceptados", n: x.convertidas, d: "Clientes convertidos", a: "/admin/solicitudes?estado=cliente_convertido" },
  ];

  return (
    <>
      <Encabezado titulo="Resumen" />

      <section aria-label="Indicadores" className="mt-8 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="hoja-lg grid gap-8 bg-negro p-6 text-blanco sm:grid-cols-[auto_1fr] sm:gap-12 sm:p-8">
          <div>
            <p className="text-[15px] text-gris-300">Total de solicitudes</p>
            <p className="mt-1 font-titulo text-[clamp(4.5rem,11vw,7rem)] font-semibold leading-none tracking-[-0.05em]">{x.total}</p>
            <dl className="mt-6 grid gap-4 border-t border-blanco/25 pt-5 text-[15px] max-sm:grid-cols-2">
              <div><dt className="text-gris-300">Se convierten en cliente</dt><dd className="font-titulo text-[23px] font-medium">{porciento(x.convertidas, x.total)}</dd></div>
              <div><dt className="text-gris-300">Propuestas que se cierran</dt><dd className="font-titulo text-[23px] font-medium">{porciento(x.convertidas, x.enviadas)}</dd></div>
            </dl>
          </div>
          <PorSemana datos={x.semanas} />
        </div>
        <ul className="grid grid-cols-2 gap-px bg-gris-200 max-xl:border-y max-xl:border-gris-200">
          {cifras.map((c) => (
            <li key={c.t} className="bg-blanco">
              <Link href={c.a} className="group flex h-full flex-col justify-between gap-4 p-4 transition-colors hover:bg-gris-100 sm:p-6">
                <span className="text-[16px] font-medium leading-snug">{c.t}</span>
                <span><span className="block font-titulo text-[clamp(2.5rem,6vw,3.4rem)] font-semibold leading-none tracking-[-0.04em]">{c.n}</span><span className="mt-2 block text-[14px] leading-snug text-gris-500">{c.d}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-[23px]">Recientes</h2>
          <Link href="/admin/solicitudes" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium underline-offset-4 hover:underline">Ver todas <ArrowRight size={16} strokeWidth={1.75} aria-hidden /></Link>
        </div>
        <TablaSolicitudes filas={(recientes ?? []) as unknown as Renglon[]} />
      </section>

      <div className="mt-16 grid gap-x-12 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
        <Barras
          titulo="Por estado"
          datos={ESTADOS.map((e) => ({ clave: e.valor, n: x.estados[e.valor] ?? 0, a: `/admin/solicitudes?estado=${e.valor}`, etiqueta: <span className="inline-flex items-center gap-2.5"><IndicadorEstado estado={e.valor} />{e.etiqueta}</span> }))}
        />
        <Barras titulo="Por nicho" datos={ordenadas(x.nichos).slice(0, 7).map(([k, n]) => ({ clave: k, n, a: `/admin/solicitudes?nicho=${k}`, etiqueta: etiquetaDe(NICHOS, k) }))} />
        <Barras titulo="Por presupuesto" datos={PRESUPUESTOS.map((p) => ({ clave: p.valor, n: x.presupuestos[p.valor] ?? 0, a: `/admin/solicitudes?presupuesto=${p.valor}`, etiqueta: p.etiqueta }))} />
      </div>
    </>
  );
}
