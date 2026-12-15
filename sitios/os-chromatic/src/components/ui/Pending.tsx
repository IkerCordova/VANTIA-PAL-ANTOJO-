import { cn } from '@/lib/cn';

/** Marca un dato que el estudio todavía no confirma. Solo se ve mientras `show_pending` sea true. */
export function Pending({ show, children = 'Por confirmar', className }: { show: boolean; children?: React.ReactNode; className?: string }) {
  if (!show) return null;
  return (
    <span className={cn('label inline-flex items-center gap-2 border border-dashed border-line-2 px-2 py-1 text-[10px] text-ash', className)}>
      <span aria-hidden className="h-1 w-1 rounded-full bg-ash" />
      {children}
    </span>
  );
}
