import * as React from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Select nativo: en iPhone abre la rueda del sistema, que es lo más rápido para elegir con el pulgar. */
export function Select({ className, wrapClassName, children, ...props }: React.ComponentProps<'select'> & { wrapClassName?: string }) {
  return (
    <div className={cn('relative w-full', wrapClassName)}>
      <select
        className={cn(
          'h-10 w-full appearance-none truncate rounded-md border border-input bg-card pr-8 pl-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 md:h-9',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
