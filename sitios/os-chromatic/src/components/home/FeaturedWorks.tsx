import Link from 'next/link';
import { Exhibition, type ExhibitionWork } from '@/components/portfolio/Exhibition';
import { ArrowSwap } from '@/components/ui/ArrowSwap';

/** Obra seleccionada de la portada: la sala de exhibición horizontal con su texto de entrada. */
export function FeaturedWorks({ works, total }: { works: ExhibitionWork[]; total: number }) {
  return (
    <Exhibition
      works={works}
      label="Obra seleccionada"
      intro={
        <>
          <p className="label text-ash">Obra seleccionada</p>
          <div>
            <h2 className="display my-8 text-[clamp(3rem,6.5vw,6.5rem)]">
              Piezas <span className="display-italic">a la medida.</span>
            </h2>
            <p className="max-w-sm text-bone-2">Neotradicional y full color pensados para la zona: composición que acompaña el cuerpo y color que se lee de lejos.</p>
          </div>
          <Link href="/portafolio" className="label link mt-8 inline-flex items-center gap-3 self-start">
            Recorrer la galería · {total} piezas <ArrowSwap size={14} />
          </Link>
        </>
      }
    />
  );
}
