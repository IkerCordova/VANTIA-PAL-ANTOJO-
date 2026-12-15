'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { cancelOwnBooking } from '@/app/actions/booking';

export function CancelBooking({ code, token }: { code: string; token: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-8 border-t border-line pt-6">
      {!confirm ? (
        <button type="button" className="label link text-ash" onClick={() => setConfirm(true)}>
          Cancelar mi cita
        </button>
      ) : (
        <div className="grid gap-4" role="alertdialog" aria-label="Confirmar cancelación">
          <p className="text-sm text-bone-2">¿Seguro? El horario se liberará para otra persona.</p>
          <div className="flex gap-3">
            <button
              type="button"
              className="btn btn-solid"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await cancelOwnBooking(code, token);
                  if (res.ok) router.refresh();
                  else setMessage(res.message);
                })
              }
            >
              {pending ? 'Cancelando…' : 'Sí, cancelar'}
            </button>
            <button type="button" className="btn btn-line" onClick={() => setConfirm(false)}>
              No
            </button>
          </div>
        </div>
      )}
      {message && (
        <p role="alert" className="mt-4 text-sm text-bone">
          {message}
        </p>
      )}
    </div>
  );
}
