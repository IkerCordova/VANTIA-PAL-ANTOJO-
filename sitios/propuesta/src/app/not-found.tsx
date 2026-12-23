import type { Metadata } from "next";
import Link from "next/link";
import { Firma } from "@/componentes/marca/Logo";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <main className="flex min-h-dvh flex-col bg-negro px-5 py-7 text-blanco sm:px-8 lg:p-14">
      <Link href="/" aria-label="VANTIA, ir al inicio"><Firma /></Link>
      <div className="my-auto">
        <h1 className="max-w-[12ch] text-[clamp(2.6rem,10vw,5.5rem)] leading-none">Esta página no existe.</h1>
        <Link href="/" className="boton boton-blanco mt-10">Ir al inicio</Link>
      </div>
    </main>
  );
}
