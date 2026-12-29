'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { moveStage } from '@/lib/actions';
import { EXTRA_STAGES, MAIN_STAGES } from '@/lib/catalog';
import type { Prospect } from '@/lib/types';
import { StageIcon } from './bits';

export function StageMenu({ p, children, align = 'start' }: { p: Prospect; children: ReactNode; align?: 'start' | 'end' }) {
  const item = (s: (typeof MAIN_STAGES)[number]) => (
    <DropdownMenuItem key={s.id} onSelect={() => moveStage(p, s.id)}>
      <StageIcon stage={s.id} className="text-foreground!" />
      <span className="flex-1">{s.label}</span>
      {p.stage === s.id && <Check className="text-foreground!" />}
    </DropdownMenuItem>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-60" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Cambiar etapa</DropdownMenuLabel>
        {MAIN_STAGES.map(item)}
        <DropdownMenuSeparator />
        {EXTRA_STAGES.map(item)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
