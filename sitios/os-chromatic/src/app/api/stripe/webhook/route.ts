import { NextResponse } from 'next/server';
import { bookingById, notifyBooking } from '@/lib/server/notify';
import { verifyStripeSignature } from '@/lib/server/stripe';
import { adminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

interface CheckoutSession {
  id: string;
  payment_status: string;
  payment_intent: string | null;
  metadata: { booking_id?: string };
}

/** Confirma el pago del depósito. Stripe reintenta si respondemos con error. */
export async function POST(req: Request) {
  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) return NextResponse.json({ error: 'Firma inválida' }, { status: 400 });
  const event = JSON.parse(payload) as { type: string; data: { object: CheckoutSession } };
  const db = adminClient();
  if (!db) return NextResponse.json({ error: 'Sin base de datos' }, { status: 503 });

  const session = event.data.object;
  const bookingId = session.metadata?.booking_id;
  if (!bookingId) return NextResponse.json({ received: true });

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    if (session.payment_status !== 'paid') return NextResponse.json({ received: true });
    const b = await bookingById(bookingId);
    if (!b || b.deposit_status === 'paid') return NextResponse.json({ received: true });
    const reactivate = b.status === 'pending' || b.status === 'cancelled';
    const { error } = await db
      .from('bookings')
      .update({ deposit_status: 'paid', stripe_payment_intent: session.payment_intent, ...(reactivate ? { status: 'awaiting_approval' } : {}) })
      .eq('id', b.id);
    if (error) {
      // El apartado venció y alguien más tomó el horario: se registra el pago y el estudio decide (reprogramar o reembolsar).
      await db.from('bookings').update({ deposit_status: 'paid', stripe_payment_intent: session.payment_intent, internal_notes: 'Depósito pagado después de vencer el apartado; el horario ya estaba ocupado. Reprogramar o reembolsar.' }).eq('id', b.id);
    }
    const fresh = await bookingById(b.id);
    if (fresh) await notifyBooking(fresh, 'deposit_paid', { notifyStudio: true });
  }
  return NextResponse.json({ received: true });
}
