import Link from "next/link";

/** Barras horizontales con su valor; cada renglón abre la lista ya filtrada. */
export function Barras({ titulo, datos, vacio }: { titulo: string; datos: { etiqueta: React.ReactNode; n: number; a: string; clave: string }[]; vacio?: string }) {
  const maximo = Math.max(1, ...datos.map((d) => d.n));
  return (
    <section>
      <h2 className="text-[20px]">{titulo}</h2>
      {datos.length ? (
        <ul className="mt-4">
          {datos.map((d) => (
            <li key={d.clave}>
              <Link href={d.a} className="group grid min-h-11 grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-x-4 border-t border-gris-200 py-2.5">
                <span className="text-[15px] group-hover:underline group-hover:underline-offset-4">{d.etiqueta}</span>
                <span className="cifras text-right text-[16px] font-medium">{d.n}</span>
                <span className="col-span-2 mt-1.5 h-1.5" aria-hidden><span className="block h-full rounded-r-[4px] bg-negro" style={{ width: d.n ? `max(4px, ${(d.n / maximo) * 100}%)` : 0 }} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[15px] text-gris-600">{vacio}</p>
      )}
    </section>
  );
}
