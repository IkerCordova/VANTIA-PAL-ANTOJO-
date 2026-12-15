import { NextResponse, type NextRequest } from 'next/server';
import { bookingContext, loadAvailability } from '@/lib/server/booking';
import { rateLimit } from '@/lib/server/guard';
import { availabilityQuery } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** Horarios libres reales de un artista, servicio y sede en un rango de fechas (máx. 62 días). */
export async function GET(req: NextRequest) {
  const parsed = availabilityQuery.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'Parámetros inválidos.' }, { status: 400 });
  const q = parsed.data;
  if (q.to < q.from || Date.parse(q.to) - Date.parse(q.from) > 62 * 86_400_000) return NextResponse.json({ error: 'Rango inválido.' }, { status: 400 });
  if (!(await rateLimit('availability', 120, 600))) return NextResponse.json({ error: 'Demasiadas consultas. Intenta en unos minutos.' }, { status: 429 });

  const ctx = await bookingContext(q.artist, q.service, q.location);
  if (!ctx) return NextResponse.json({ error: 'Opción no disponible.' }, { status: 404 });
  try {
    const { window, days } = await loadAvailability(ctx, q.from, q.to);
    return NextResponse.json(
      {
        timezone: ctx.location.timezone,
        window,
        days: days.map((d) => ({ date: d.date, closed: d.closed, full: d.full, slots: d.slots.map((s) => new Date(s.start).toISOString()) })),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ error: 'No pudimos leer la agenda.' }, { status: 503 });
  }
}
