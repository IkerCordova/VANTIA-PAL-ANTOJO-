import { BODY_ZONE_LABEL, COLOR_LABEL } from './labels';
import type { SiteContent, Work } from './types';

/** "Neotradicional · Full Color · Pecho" */
export function workMeta(c: Pick<SiteContent, 'styles'>, w: Work, opts: { zone?: boolean } = {}) {
  const styles = w.style_ids.map((id) => c.styles.find((s) => s.id === id)?.name).filter(Boolean) as string[];
  return [styles[0], w.color_mode ? COLOR_LABEL[w.color_mode] : null, opts.zone !== false && w.body_zone ? BODY_ZONE_LABEL[w.body_zone] : null]
    .filter(Boolean)
    .join(' · ');
}

export function citiesLabel(c: Pick<SiteContent, 'locations'>) {
  return c.locations.map((l) => l.name).join(' — ');
}
