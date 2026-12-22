import Link from "next/link";
import { LogOut } from "lucide-react";
import { salir } from "@/app/admin/acciones";
import { Firma } from "@/componentes/marca/Logo";
import { Actualizar, Navegacion } from "@/componentes/panel/interactivos";
import { exigirAdministrador } from "@/servidor/sesion";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const { db, correo } = await exigirAdministrador();
  const { count } = await db.from("solicitudes").select("id", { count: "exact", head: true }).eq("estado", "nueva");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <header className="bg-negro px-5 pb-3 pt-[max(16px,env(safe-area-inset-top))] text-blanco sm:px-8 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-6 lg:py-8">
        <div className="flex items-center justify-between">
          <Link href="/admin" aria-label="VANTIA, resumen del panel" className="lg:px-4"><Firma /></Link>
          <form action={salir} className="lg:hidden"><button className="inline-flex min-h-11 items-center gap-2 text-[15px] text-gris-300">Salir <LogOut size={16} strokeWidth={1.75} aria-hidden /></button></form>
        </div>
        <div className="mt-2 lg:mt-12"><Navegacion nuevas={count ?? 0} /></div>
        <div className="mt-auto hidden px-4 text-[14px] text-gris-400 lg:block">
          <p className="truncate" title={correo}>{correo}</p>
          <form action={salir}><button className="mt-1 inline-flex min-h-11 items-center gap-2 text-[15px] text-gris-300 hover:text-blanco"><LogOut size={16} strokeWidth={1.75} aria-hidden /> Salir</button></form>
        </div>
      </header>
      <main className="min-w-0 px-5 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-11 xl:px-16"><div className="mx-auto max-w-[1180px]">{children}</div></main>
      <Actualizar />
    </div>
  );
}
