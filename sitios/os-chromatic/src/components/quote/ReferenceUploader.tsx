'use client';

import { useId, useRef, useState } from 'react';
import { createReferenceUploads } from '@/app/actions/quote';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { MAX_REFERENCE_BYTES, MAX_REFERENCES, REFERENCE_TYPES } from '@/lib/validation';

export interface RefItem {
  key: string;
  name: string;
  preview: string | null;
  status: 'uploading' | 'done' | 'error';
  path?: string;
  error?: string;
}

const MAX_SIDE = 2400;

/** Reduce fotos grandes en el navegador antes de subirlas (más rápido en datos móviles). */
async function prepare(file: File): Promise<{ blob: Blob; type: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return { blob: file, type: file.type };
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 2.5 * 1024 * 1024) return { blob: file, type: file.type };
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.86));
    return blob && blob.size < file.size ? { blob, type: 'image/jpeg' } : { blob: file, type: file.type };
  } catch {
    return { blob: file, type: file.type };
  }
}

export function ReferenceUploader({ items, setItems, enabled }: { items: RefItem[]; setItems: React.Dispatch<React.SetStateAction<RefItem[]>>; enabled: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const swap = useRef<HTMLInputElement>(null);
  const swapKey = useRef<string | null>(null);
  const folder = useRef<string | undefined>(undefined);
  const [drag, setDrag] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const patch = (key: string, p: Partial<RefItem>) => setItems((all) => all.map((it) => (it.key === key ? { ...it, ...p } : it)));

  /** Agrega imágenes; con `replaceKey` sustituye esa referencia en su mismo lugar. */
  const add = async (list: FileList | File[], replaceKey?: string) => {
    setNotice(null);
    const room = replaceKey ? 1 : MAX_REFERENCES - items.filter((i) => i.status !== 'error').length;
    const files = Array.from(list).filter((f) => {
      const type = f.type || (/\.(heic|heif)$/i.test(f.name) ? 'image/heic' : '');
      return REFERENCE_TYPES.includes(type);
    });
    if (files.length < list.length) setNotice('Algunos archivos no son imágenes compatibles (JPG, PNG, WebP o HEIC).');
    const batch = files.slice(0, Math.max(0, room));
    if (files.length > batch.length) setNotice(`Máximo ${MAX_REFERENCES} imágenes por solicitud.`);
    if (!batch.length) return;

    const prepared = await Promise.all(batch.map(prepare));
    const tooBig = prepared.findIndex((p) => p.blob.size > MAX_REFERENCE_BYTES);
    if (tooBig >= 0) {
      setNotice(`"${batch[tooBig].name}" pesa más de 15 MB.`);
      return;
    }
    const fresh: RefItem[] = batch.map((f, i) => ({
      key: `${Date.now()}-${i}-${f.name}`,
      name: f.name,
      preview: prepared[i].type === 'image/heic' || prepared[i].type === 'image/heif' ? null : URL.createObjectURL(prepared[i].blob),
      status: 'uploading',
    }));
    setItems((all) => {
      const at = replaceKey ? all.findIndex((i) => i.key === replaceKey) : -1;
      if (at < 0) return [...all, ...fresh];
      const old = all[at];
      if (old.preview) URL.revokeObjectURL(old.preview);
      return [...all.slice(0, at), ...fresh, ...all.slice(at + 1)];
    });

    const res = await createReferenceUploads(
      prepared.map((p) => ({ type: p.type === 'image/heif' ? 'image/heif' : p.type || 'image/heic', size: p.blob.size })),
      folder.current,
    );
    if (!res.ok) {
      fresh.forEach((f) => patch(f.key, { status: 'error', error: res.message }));
      return;
    }
    folder.current = res.folder;
    // El cliente de Supabase solo se descarga cuando alguien sube una imagen.
    const { browserClient } = await import('@/lib/supabase/browser');
    const storage = browserClient().storage.from('references');
    await Promise.all(
      res.uploads.map(async (u, i) => {
        const { error } = await storage.uploadToSignedUrl(u.path, u.token, prepared[i].blob, { contentType: prepared[i].type, upsert: false });
        patch(fresh[i].key, error ? { status: 'error', error: 'No se pudo subir. Intenta de nuevo.' } : { status: 'done', path: u.path });
      }),
    );
  };

  const remove = (key: string) =>
    setItems((all) => {
      const it = all.find((i) => i.key === key);
      if (it?.preview) URL.revokeObjectURL(it.preview);
      return all.filter((i) => i.key !== key);
    });

  if (!enabled) {
    return (
      <div className="border border-dashed border-line-2 p-6 text-bone-2">
        <p className="label mb-3 flex items-center gap-3 text-bone">
          <Icon name="upload" size={16} /> Subida no disponible en este momento
        </p>
        Al terminar podrás enviar tu solicitud por WhatsApp y adjuntar ahí tus imágenes.
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void add(e.dataTransfer.files);
        }}
        className={cn(
          'group flex cursor-pointer flex-col items-center justify-center gap-4 border border-dashed px-6 py-14 text-center transition-colors focus-within:border-bone',
          drag ? 'border-bone bg-bone/5' : 'border-line-2 hover:border-bone/60',
        )}
      >
        <Icon name="upload" size={22} className="text-ash transition-colors group-hover:text-bone" />
        <span className="text-lg">Arrastra tus imágenes o elige desde tu dispositivo</span>
        <span className="label text-ash">
          JPG · PNG · WebP · HEIC — hasta {MAX_REFERENCES} imágenes de 15 MB
        </span>
        <input
          ref={input}
          id={id}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) void add(e.target.files);
            e.target.value = '';
          }}
        />
      </label>
      <input
        ref={swap}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const key = swapKey.current;
          if (e.target.files?.length && key) void add(e.target.files, key);
          swapKey.current = null;
          e.target.value = '';
        }}
      />
      {notice && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-bone">
          <Icon name="alert" size={14} /> {notice}
        </p>
      )}
      {items.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3" aria-label="Referencias">
          {items.map((it, i) => (
            <li key={it.key}>
              <div className="relative aspect-[4/5] overflow-hidden border border-line bg-ink-2">
                {it.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.preview} alt={`Referencia ${i + 1}: ${it.name}`} className={cn('h-full w-full object-cover transition-opacity duration-500', it.status !== 'done' && 'opacity-40')} />
                ) : (
                  <span className="label absolute inset-0 grid place-items-center p-2 text-center text-ash">{it.name.split('.').pop()}</span>
                )}
                <span className="index absolute top-2 left-2 bg-ink/70 px-1.5 py-0.5 text-bone-2">{String(i + 1).padStart(2, '0')}</span>
                {it.status === 'uploading' && (
                  <span className="absolute inset-x-0 bottom-0 h-px overflow-hidden bg-line" aria-hidden>
                    <span className="block h-full w-1/3 animate-[upload_1.1s_ease-in-out_infinite] bg-bone" />
                  </span>
                )}
                {it.status === 'error' && <span className="absolute inset-0 grid place-items-center bg-ink/70 p-3 text-center text-xs text-bone">{it.error}</span>}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-xs text-ash" aria-live="polite">
                  {it.status === 'uploading' ? 'Subiendo…' : it.status === 'done' ? 'Lista' : 'Error'}
                </span>
                <span className="flex shrink-0 gap-3">
                  <button
                    type="button"
                    className="label link text-ash hover:text-bone disabled:opacity-40"
                    disabled={it.status === 'uploading'}
                    onClick={() => {
                      swapKey.current = it.key;
                      swap.current?.click();
                    }}
                    aria-label={`Cambiar ${it.name}`}
                  >
                    Cambiar
                  </button>
                  <button type="button" className="label link text-ash hover:text-bone" onClick={() => remove(it.key)} aria-label={`Quitar ${it.name}`}>
                    Quitar
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
