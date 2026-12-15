import type { Metadata } from 'next';
import { PageHead } from '@/components/admin/fields';
import { PricingEditor } from '@/components/admin/PricingEditor';
import { EMPTY_PRICING, pricingConfigSchema } from '@/lib/pricing/engine';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Tarifas' };

export default async function PricingAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const [{ data: row }, { data: settings }, { data: styles }, { data: artists }] = await Promise.all([
    db.from('pricing').select('config, updated_at').eq('id', 1).maybeSingle(),
    db.from('settings').select('currency, show_estimates').eq('id', 1).single(),
    db.from('styles').select('id, name').eq('is_offered', true).order('sort'),
    db.from('artists').select('id, name').eq('is_active', true).order('sort'),
  ]);
  const parsed = pricingConfigSchema.safeParse(row?.config ?? {});
  const currency = settings?.currency ?? 'MXN';
  return (
    <>
      <PageHead
        title="Tarifas"
        description={`El cotizador del sitio calcula rangos solo con estas cifras; no hay precios inventados. ${settings?.show_estimates === false ? 'Ahora mismo los rangos están ocultos al cliente (Ajustes → Cotizador).' : ''}`}
      />
      {!parsed.success && <p className="mb-8 border border-dashed border-line-2 p-4 text-sm text-ash">La configuración guardada no era válida; se muestra vacía. Captúrala de nuevo.</p>}
      <PricingEditor initial={parsed.success ? parsed.data : EMPTY_PRICING} currency={currency} styles={styles ?? []} artists={artists ?? []} />
    </>
  );
}
