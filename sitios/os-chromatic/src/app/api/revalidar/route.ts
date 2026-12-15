import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { CONTENT_TAG } from '@/lib/data/content';

export const dynamic = 'force-dynamic';

/** Refresca el contenido en caché tras editar la base de datos fuera del panel. Requiere CRON_SECRET. */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  revalidateTag(CONTENT_TAG);
  return NextResponse.json({ revalidated: true });
}
