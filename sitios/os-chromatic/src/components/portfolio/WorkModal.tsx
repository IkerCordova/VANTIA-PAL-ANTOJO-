'use client';

import { useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { useEffect } from 'react';
import { Icon } from '@/components/ui/Icon';
import { getLenis } from '@/components/motion/Motion';

/** Ventana a pantalla completa sobre la galería. La URL cambia: se puede compartir y "atrás" la cierra. */
export function WorkModal({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    getLenis()?.stop();
    return () => getLenis()?.start();
  }, []);
  return (
    <Dialog.Root defaultOpen onOpenChange={(open) => !open && router.back()}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div className="fixed inset-0 z-[70] bg-ink/90 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} />
        </Dialog.Overlay>
        <Dialog.Content asChild aria-describedby={undefined}>
          <motion.div
            className="fixed inset-0 z-[71] overflow-y-auto overscroll-contain bg-ink focus:outline-none"
            data-lenis-prevent
            initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          >
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            <div className="sticky top-0 z-10 flex justify-end bg-gradient-to-b from-ink to-transparent">
              <div className="wrap flex h-[var(--header-h)] items-center justify-between">
                <span className="label text-ash">Portafolio</span>
                <Dialog.Close className="label flex items-center gap-3 py-3 text-bone-2 hover:text-bone">
                  Cerrar <Icon name="close" size={18} />
                </Dialog.Close>
              </div>
            </div>
            <div className="wrap pb-20">{children}</div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
