import type { Service, StudioSettings } from '@/lib/types';

/** Depósito aplicable: el del servicio, o el general si es un monto fijo. Null = no se cobra. Compartido por cliente y servidor. */
export function depositFor(s: StudioSettings, service: Service): number | null {
  if (!service.requires_deposit && !s.deposit_required) return null;
  const amount = service.deposit_amount ?? (s.deposit_type === 'fixed' ? s.deposit_amount : null);
  return amount && amount > 0 ? amount : null;
}
