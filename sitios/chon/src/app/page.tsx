import { Carta } from '@/components/carta/Carta';
import { DialogoPlatillo } from '@/components/carta/DialogoPlatillo';
import { Cabecera } from '@/components/cromo/Cabecera';
import { Cargador } from '@/components/cromo/Cargador';
import { Cursor } from '@/components/cromo/Cursor';
import { Experiencia } from '@/components/Experiencia';
import { Hero } from '@/components/hero/Hero';
import { Destacados } from '@/components/secciones/Destacados';
import { Manifiesto } from '@/components/secciones/Manifiesto';
import { Pie } from '@/components/secciones/Pie';
import { Reservar } from '@/components/secciones/Reservar';
import { Sucursales } from '@/components/secciones/Sucursales';

export default function Pagina() {
  return (
    <Experiencia>
      <a
        href="#carta"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-sal focus:px-5 focus:py-3 focus:text-carbon"
      >
        Ir a la carta
      </a>
      <noscript>
        <style>{`.cargador{display:none!important}#inicio [style*="translateY"]{transform:none!important;opacity:1!important}`}</style>
      </noscript>
      <Cargador />
      <Cabecera />
      <main>
        <Hero />
        <Manifiesto />
        <Destacados />
        <Carta />
        <Sucursales />
        <Reservar />
      </main>
      <Pie />
      <DialogoPlatillo />
      <Cursor />
    </Experiencia>
  );
}
