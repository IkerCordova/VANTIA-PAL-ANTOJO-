'use client';

import { motion, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';

/**
 * Cursor de escritorio: punto + anillo. Crece sobre elementos interactivos y
 * muestra una palabra sobre los platillos (data-cursor-texto="Ver").
 * Solo con puntero fino y sin "reducir movimiento".
 */
export function Cursor() {
  const [activo, setActivo] = useState(false);
  const [estado, setEstado] = useState<'normal' | 'activo' | 'texto'>('normal');
  const [texto, setTexto] = useState('');
  const [visible, setVisible] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ax = useSpring(x, { stiffness: 380, damping: 32, mass: 0.5 });
  const ay = useSpring(y, { stiffness: 380, damping: 32, mass: 0.5 });

  useEffect(() => {
    const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fino || reducir) return;
    setActivo(true);
    document.documentElement.classList.add('con-cursor');

    const mover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const objetivo = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '[data-cursor-texto], [data-cursor], a, button, input, select, textarea, label, [role="button"]',
      );
      if (objetivo?.dataset.cursorTexto) {
        setEstado('texto');
        setTexto(objetivo.dataset.cursorTexto);
      } else if (objetivo) {
        setEstado('activo');
      } else {
        setEstado('normal');
      }
    };
    const salir = () => setVisible(false);
    window.addEventListener('pointermove', mover, { passive: true });
    document.addEventListener('pointerleave', salir);
    return () => {
      window.removeEventListener('pointermove', mover);
      document.removeEventListener('pointerleave', salir);
      document.documentElement.classList.remove('con-cursor');
    };
  }, [x, y]);

  if (!activo) return null;

  const tam = estado === 'texto' ? 88 : estado === 'activo' ? 52 : 34;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[120]" style={{ opacity: visible ? 1 : 0, transition: 'opacity .3s' }}>
      <motion.div className="fixed left-0 top-0" style={{ x: ax, y: ay }}>
        <motion.div
          className="grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
          animate={{
            width: tam,
            height: tam,
            backgroundColor: estado === 'texto' ? 'rgba(232,87,31,1)' : 'rgba(232,87,31,0)',
            borderColor: estado === 'texto' ? 'rgba(232,87,31,0)' : estado === 'activo' ? 'rgba(232,87,31,.9)' : 'rgba(243,237,227,.45)',
          }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ borderWidth: 1, borderStyle: 'solid' }}
        >
          <motion.span
            className="rotulo !text-[10px] text-carbon"
            animate={{ opacity: estado === 'texto' ? 1 : 0, scale: estado === 'texto' ? 1 : 0.6 }}
          >
            {texto}
          </motion.span>
        </motion.div>
      </motion.div>
      <motion.div className="fixed left-0 top-0" style={{ x, y }}>
        <div
          className="h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-llama transition-opacity duration-300"
          style={{ opacity: estado === 'texto' ? 0 : 1 }}
        />
      </motion.div>
    </div>
  );
}
