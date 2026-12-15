import type { Metadata } from 'next';
import { setMessageStatus } from '@/app/actions/admin/crm';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, Empty, PageHead } from '@/components/admin/fields';
import { shortDate } from '@/lib/server/admin-data';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Mensajes' };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ archivados?: string }> }) {
  const [{ db }, sp] = await Promise.all([requireRole(['owner', 'admin']), searchParams]);
  const archived = Boolean(sp.archivados);
  const { data } = await db.from('contact_messages').select('*').in('status', archived ? ['archived'] : ['new', 'read']).order('created_at', { ascending: false }).limit(200);
  return (
    <>
      <PageHead title="Mensajes" description="Del formulario de contacto.">
        <a href={archived ? '/admin/mensajes' : '/admin/mensajes?archivados=1'} className="label link text-ash">
          {archived ? 'Ver bandeja' : 'Ver archivados'}
        </a>
      </PageHead>
      {!data?.length ? (
        <Empty>Sin mensajes.</Empty>
      ) : (
        <ul className="grid gap-4">
          {data.map((m) => (
            <li key={m.id} className="border border-line p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-lg">
                    {m.name} {m.status === 'new' && <Badge tone="solid">Nuevo</Badge>}
                  </p>
                  <p className="mt-1 text-sm text-ash">
                    <a href={`mailto:${m.email}`} className="link">
                      {m.email}
                    </a>
                    {m.phone ? ` · ${m.phone}` : ''} · {shortDate(m.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  {m.status === 'new' && (
                    <ActionForm action={setMessageStatus} submit="Marcar leído" variant="line" inline>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="status" value="read" />
                    </ActionForm>
                  )}
                  <ActionForm action={setMessageStatus} submit={m.status === 'archived' ? 'Restaurar' : 'Archivar'} variant="line" inline>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value={m.status === 'archived' ? 'read' : 'archived'} />
                  </ActionForm>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-bone-2">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
