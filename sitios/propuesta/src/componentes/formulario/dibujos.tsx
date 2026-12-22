import { AppWindow, CalendarCheck, Compass, GalleryHorizontalEnd, LayoutPanelTop, Layers, ShoppingBag, SlidersHorizontal, Tags, Ticket, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export const ICONO_TIPO: Record<string, LucideIcon> = {
  corporativa: LayoutPanelTop,
  landing: AppWindow,
  ecommerce: ShoppingBag,
  catalogo: Tags,
  reservas: CalendarCheck,
  eventos: Ticket,
  portafolio: GalleryHorizontalEnd,
  plataforma: Layers,
  asesoria: Compass,
};

/** Miniatura de cada estilo: una página en blanco y negro resuelta de esa manera. */
export function DibujoEstilo({ valor, elegida }: { valor: string; elegida: boolean }) {
  const t = elegida ? "#fff" : "#0a0a0a"; // tinta
  const f = elegida ? "#000" : "#fff"; // fondo
  const g = elegida ? "#5c5c5c" : "#c9c9c9"; // gris
  const dibujos: Record<string, React.ReactNode> = {
    minimalista: (<><rect x="14" y="14" width="10" height="3" fill={t} /><rect x="14" y="46" width="52" height="5" fill={t} /><rect x="14" y="56" width="26" height="2.5" fill={g} /></>),
    elegante: (<><rect width="60" height="84" x="60" fill={t} /><circle cx="90" cy="42" r="17" fill="none" stroke={f} strokeWidth="1" /><path d="M14 40h30M14 47h20" stroke={t} strokeWidth="1" /><text x="13" y="30" fontSize="17" fontFamily="Georgia,serif" fontStyle="italic" fill={t}>Aa</text></>),
    tecnologico: (<><path d="M0 21h120M0 42h120M0 63h120M30 0v84M60 0v84M90 0v84" stroke={g} strokeWidth=".7" /><rect x="30" y="21" width="60" height="42" fill={t} /><path d="M38 52l9-11 8 6 9-13 9 8 9-10" fill="none" stroke={f} strokeWidth="2" /></>),
    corporativo: (<><rect width="120" height="12" fill={t} /><rect x="10" y="22" width="46" height="5" fill={t} /><rect x="10" y="31" width="38" height="2.5" fill={g} /><rect x="10" y="36" width="42" height="2.5" fill={g} /><rect x="66" y="20" width="44" height="24" fill={g} />{[10, 45, 80].map((x) => <rect key={x} x={x} y="54" width="30" height="20" fill="none" stroke={t} />)}</>),
    creativo: (<><circle cx="86" cy="30" r="25" fill={t} /><path d="M0 84 L34 18 h26 L26 84Z" fill={g} /><rect x="22" y="44" width="58" height="9" transform="rotate(-8 50 48)" fill={t} stroke={f} strokeWidth="2" /><path d="M78 66q8-9 15 0t15 0" fill="none" stroke={t} strokeWidth="2.5" /></>),
    comercial: (<><rect width="120" height="26" fill={t} /><text x="10" y="18" fontSize="14" fontWeight="700" fontFamily="Arial,sans-serif" fill={f}>−30%</text><rect x="82" y="8" width="28" height="10" fill={f} />{[8, 44, 80].map((x) => <g key={x}><rect x={x} y="34" width="32" height="26" fill={g} /><rect x={x} y="64" width="18" height="3" fill={t} /><rect x={x} y="70" width="32" height="7" fill={t} /></g>)}</>),
  };
  if (!dibujos[valor]) return null;
  return (
    <svg viewBox="0 0 120 84" className={cn("w-full border transition-colors", elegida ? "border-gris-600" : "border-gris-200")} aria-hidden style={{ background: f }}>
      {dibujos[valor]}
    </svg>
  );
}

/** Tres trazos inclinados que se llenan según el alcance del proyecto. */
export function MedidorNivel({ valor }: { valor: string }) {
  const n = { basico: 1, intermedio: 2, avanzado: 3 }[valor];
  if (!n) {
    const Icono = valor === "personalizado" ? SlidersHorizontal : Compass;
    return <span className="grid w-10 flex-none place-items-center" aria-hidden><Icono size={23} strokeWidth={1.4} /></span>;
  }
  return (
    <span className="flex w-10 flex-none justify-center gap-1" aria-hidden>
      {[1, 2, 3].map((i) => <span key={i} className={cn("sesgo h-5 w-2 border border-current", i <= n && "bg-current")} />)}
    </span>
  );
}
