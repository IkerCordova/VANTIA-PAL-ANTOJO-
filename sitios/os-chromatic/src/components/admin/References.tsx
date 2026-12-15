import type { SupabaseClient } from '@supabase/supabase-js';

/** Referencias privadas del cliente con enlaces firmados de 1 hora. */
export async function References({ db, paths }: { db: SupabaseClient; paths: string[] }) {
  if (!paths.length) return <p className="text-sm text-ash">Sin imágenes de referencia.</p>;
  const { data } = await db.storage.from('references').createSignedUrls(paths, 3600);
  return (
    <div>
      <p className="label mb-3 text-ash">Referencias ({paths.length})</p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {(data ?? []).map((r) =>
          r.signedUrl ? (
            <li key={r.path}>
              <a href={r.signedUrl} target="_blank" rel="noopener noreferrer" className="block aspect-square overflow-hidden border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.signedUrl} alt="Referencia del cliente" className="h-full w-full object-cover" loading="lazy" />
              </a>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}
