'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { mediaSrc } from '@/lib/media';
import { browserClient } from '@/lib/supabase/browser';
import type { MediaRef } from '@/lib/types';

const MAX = 2400;

/** Reduce, mide y saca el color dominante de la imagen antes de subirla. */
async function prepare(file: File) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const tiny = document.createElement('canvas');
  tiny.width = tiny.height = 8;
  const t = tiny.getContext('2d')!;
  t.drawImage(bmp, 0, 0, 8, 8);
  const px = t.getImageData(0, 0, 8, 8).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < px.length; i += 4) {
    r += px[i];
    g += px[i + 1];
    b += px[i + 2];
  }
  const n = px.length / 4;
  const hex = '#' + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((x) => (x ? res(x) : rej(new Error('blob'))), 'image/jpeg', 0.88));
  return { blob, width: w, height: h, color: hex };
}

export function MediaInput({ name, folder, label = 'Imagen', defaultValue, required }: { name: string; folder: string; label?: string; defaultValue?: MediaRef | null; required?: boolean }) {
  const [media, setMedia] = useState<MediaRef | null>(defaultValue ?? null);
  const [alt, setAlt] = useState(defaultValue?.alt ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = media ? JSON.stringify({ ...media, alt: alt.trim() || media.alt }) : '';

  return (
    <div className="grid gap-4">
      <span className="label text-ash">
        {label}
        {required && ' *'}
      </span>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="relative grid h-40 w-32 shrink-0 place-items-center overflow-hidden border border-line bg-ink-2" style={{ backgroundColor: media?.color ?? undefined }}>
          {media ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaSrc(media)} alt="" className="h-full w-full object-cover" />
          ) : (
            <Icon name="upload" size={20} className="text-ash" />
          )}
          {busy && <span className="label absolute inset-0 grid place-items-center bg-ink/70">Subiendo…</span>}
        </div>
        <div className="grid min-w-56 flex-1 gap-4">
          <label className="btn btn-line w-fit cursor-pointer">
            <Icon name="upload" size={16} /> {media ? 'Reemplazar' : 'Subir imagen'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setBusy(true);
                setError(null);
                try {
                  const p = await prepare(file);
                  const path = `${folder}/${crypto.randomUUID()}.jpg`;
                  const { error: up } = await browserClient().storage.from('public-media').upload(path, p.blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
                  if (up) throw up;
                  setMedia({ path, width: p.width, height: p.height, color: p.color, alt: alt || file.name.replace(/\.[^.]+$/, '') });
                } catch {
                  setError('No se pudo subir. Revisa que tu sesión siga activa e intenta de nuevo.');
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          <label className="flex flex-col">
            <span className="label text-ash">Texto alternativo</span>
            <input value={alt} onChange={(e) => setAlt(e.currentTarget.value)} placeholder="Describe lo que se ve (accesibilidad y SEO)" className="field" />
          </label>
          {media?.provisional && <p className="text-xs text-ash">Foto provisional tomada de redes: reemplázala por el original en alta resolución.</p>}
          {error && (
            <p role="alert" className="text-sm text-bone">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
