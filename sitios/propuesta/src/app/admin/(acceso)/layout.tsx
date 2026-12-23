import Link from "next/link";
import { Firma, Logo } from "@/componentes/marca/Logo";

export default function Acceso({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <header className="relative overflow-hidden bg-negro px-5 py-5 text-blanco sm:px-8 lg:p-14">
        <Link href="/" aria-label="VANTIA, ir al inicio" className="relative z-10 inline-flex"><Firma /></Link>
        <Logo className="absolute left-[14%] top-1/2 hidden w-[72%] -translate-y-1/2 lg:block" />
      </header>
      <main className="flex items-center px-5 py-12 sm:px-8 lg:px-[clamp(48px,8vw,140px)]"><div className="w-full max-w-[400px] max-lg:self-start max-lg:pt-[6vh]">{children}</div></main>
    </div>
  );
}
