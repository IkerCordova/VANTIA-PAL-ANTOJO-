import { Icon, type IconName } from '@/components/ui/Icon';

/** Flecha que sale por un lado y entra por el otro al pasar el puntero (ver .btn-arrow). */
export function ArrowSwap({ name = 'arrow', size = 16 }: { name?: IconName; size?: number }) {
  return (
    <span className="btn-arrow" aria-hidden>
      <Icon name={name} size={size} />
      <Icon name={name} size={size} />
    </span>
  );
}
