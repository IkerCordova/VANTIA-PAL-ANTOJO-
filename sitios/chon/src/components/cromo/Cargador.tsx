'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { useExperiencia } from '../Experiencia';
import { Emblema } from '../ui/base';

const CLAVE = 'chon:cargado';

/**
 * Entrada cinematográfica breve. Espera a las tipografías (mínimo 1.3 s, máximo 2.8 s),
 * se muestra una vez por sesión y se omite con "reducir movimiento".
 * El contenido ya está en el HTML debajo: el cargador no bloquea a buscadores.
 */
export function Cargador() {
  const { revelar } = useExperiencia();
  const [visible, setVisible] = useState(true);
  const [avance, setAvance] = useState(0);

  useEffect(() => {
    let visto = false;
    try {
      visto = sessionStorage.getItem(CLAVE) === '1';
    } catch {}
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (visto || reducir) {
      setVisible(false);
      revelar();
      return;
    }
    const inicio = performance.now();
    let listo = false;
    let raf = 0;
    const tick = () => {
      const t = (performance.now() - inicio) / 1300;
      setAvance((a) => Math.max(a, Math.min(listo ? 1 : 0.86, t)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const fuentes = document.fonts?.ready ?? Promise.resolve();
    const minimo = new Promise((r) => setTimeout(r, 1300));
    const maximo = new Promise((r) => setTimeout(r, 2800));
    Promise.race([Promise.all([fuentes, minimo]), maximo]).then(() => {
      listo = true;
      setAvance(1);
      setTimeout(() => {
        cancelAnimationFrame(raf);
        setVisible(false);
        revelar();
        try {
          sessionStorage.setItem(CLAVE, '1');
        } catch {}
      }, 380);
    });
    return () => cancelAnimationFrame(raf);
  }, [revelar]);

  const letras = RESTAURANTE.nombre.split('');

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cargador"
          className="cargador fixed inset-0 z-[100] grid place-items-center bg-carbon"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 1.05, ease: [0.65, 0, 0.35, 1] }}
          aria-hidden
        >
          <div className="flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.85, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <Emblema className="h-16 w-16 text-llama" />
            </motion.div>
            <div className="mt-6 flex overflow-hidden font-display text-[56px] leading-none tracking-[0.18em] text-sal">
              {letras.map((l, i) => (
                <motion.span
                  key={i}
                  initial={{ y: '110%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 1, delay: 0.15 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {l}
                </motion.span>
              ))}
            </div>
            <div className="relative mt-8 h-px w-40 overflow-hidden bg-sal/10">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-ambar via-llama to-brasa"
                style={{ width: `${avance * 100}%` }}
              />
            </div>
            <p className="rotulo mt-4 text-ceniza">{RESTAURANTE.edicionCarta}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
