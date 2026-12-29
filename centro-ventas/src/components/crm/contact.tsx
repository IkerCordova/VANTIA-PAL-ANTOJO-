'use client';

import { Mail, MessageCircle, Phone } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { telHref, waHref } from '@/lib/format';
import { callable, waNumber } from '@/lib/insights';
import type { Prospect } from '@/lib/types';
import { openDialog } from '@/lib/ui-store';

type Btn = Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className'> & { p: Prospect; iconOnly?: boolean; /** Pregunta el resultado al volver */ ask?: boolean };

const Off = ({ label, icon: Icon, iconOnly, why, ...b }: Omit<Btn, 'p' | 'ask'> & { label: string; icon: typeof Phone; why: string }) => (
  <Button {...b} disabled title={why} aria-label={`${label}: ${why}`}><Icon />{!iconOnly && label}</Button>
);

/** Abrir el teléfono no registra nada: solo cuenta cuando se dice cómo salió la llamada. */
export function CallButton({ p, iconOnly, ask = true, ...b }: Btn) {
  if (!callable(p)) return <Off {...b} iconOnly={iconOnly} label="Llamar" icon={Phone} why={p.phone_invalid ? 'Número marcado como incorrecto' : 'Sin teléfono válido'} />;
  return (
    <Button asChild {...b}>
      <a href={telHref(p.phone)} aria-label={`Llamar a ${p.name}`} onClick={(e) => { e.stopPropagation(); if (ask) openDialog({ kind: 'log', type: 'llamada', prospectId: p.id, question: true }); }}>
        <Phone />{!iconOnly && 'Llamar'}
      </a>
    </Button>
  );
}

export function useWaText(p: Prospect) {
  const { settings, name } = useCrm();
  return settings.waTemplate
    .replaceAll('{contacto}', p.contact_name.split(' ')[0] || '')
    .replaceAll('{negocio}', p.name)
    .replaceAll('{yo}', name)
    .replace(/ +([,.!])/g, '$1');
}

export function WaButton({ p, iconOnly, ask = true, ...b }: Btn) {
  const n = waNumber(p);
  const text = useWaText(p);
  if (!n) return <Off {...b} iconOnly={iconOnly} label="WhatsApp" icon={MessageCircle} why="Sin número válido" />;
  return (
    <Button asChild {...b}>
      <a href={waHref(n, text)} target="_blank" rel="noopener noreferrer" aria-label={`Abrir WhatsApp de ${p.name}`} onClick={(e) => { e.stopPropagation(); if (ask) openDialog({ kind: 'log', type: 'whatsapp', prospectId: p.id, question: true }); }}>
        <MessageCircle />{!iconOnly && 'WhatsApp'}
      </a>
    </Button>
  );
}

export function MailButton({ p, iconOnly, ...b }: Btn) {
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return <Off {...b} iconOnly={iconOnly} label="Correo" icon={Mail} why="Sin correo registrado" />;
  return (
    <Button asChild {...b}>
      <a href={`mailto:${encodeURIComponent(p.email).replace('%40', '@')}`} aria-label={`Enviar correo a ${p.name}`} onClick={(e) => { e.stopPropagation(); openDialog({ kind: 'log', type: 'correo', prospectId: p.id, question: true }); }}>
        <Mail />{!iconOnly && 'Correo'}
      </a>
    </Button>
  );
}
