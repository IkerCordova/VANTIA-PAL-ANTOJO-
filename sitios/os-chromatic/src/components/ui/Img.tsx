import Image from 'next/image';
import { BLUR } from '@/content/fotos';
import { mediaSrc } from '@/lib/media';
import type { MediaRef } from '@/lib/types';
import { cn } from '@/lib/cn';

/**
 * Imagen del sistema: AVIF/WebP en el tamaño justo (next/image), marcador con el color
 * dominante y miniatura difusa mientras carga. Con `fill` ocupa su contenedor.
 */
export function Img({
  media,
  sizes,
  fill,
  priority,
  className,
  imgClassName,
}: {
  media: MediaRef;
  sizes: string;
  fill?: boolean;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  const src = mediaSrc(media);
  const blur = BLUR[media.path];
  return (
    <div
      className={cn(fill ? 'absolute inset-0 overflow-hidden' : 'relative overflow-hidden', className)}
      style={{ backgroundColor: media.color ?? 'var(--color-ink-2)', ...(fill ? {} : { aspectRatio: `${media.width} / ${media.height}` }) }}
    >
      <Image
        src={src}
        alt={media.alt}
        fill
        sizes={sizes}
        priority={priority}
        placeholder={blur ? 'blur' : 'empty'}
        blurDataURL={blur}
        className={cn('object-cover', imgClassName)}
      />
    </div>
  );
}
