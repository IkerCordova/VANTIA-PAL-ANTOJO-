import { signOut } from '@/app/actions/admin/auth';
import { AdminNav } from '@/components/admin/AdminNav';
import { ROLE_LABEL } from '@/lib/labels';
import { isAdminRole, requireStaff } from '@/lib/server/admin';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { db, staff, user } = await requireStaff();
  if (!staff) {
    return (
      <main className="grid min-h-svh place-items-center bg-ink px-6 text-bone">
        <div className="max-w-md">
          <h1 className="display text-4xl">Sin acceso</h1>
          <p className="mt-4 text-bone-2">La cuenta {user.email} no pertenece al equipo del estudio. Pide al dueño que te invite desde Equipo.</p>
          <form action={signOut} className="mt-8">
            <button className="btn btn-line">Salir</button>
          </form>
        </div>
      </main>
    );
  }
  const admin = isAdminRole(staff.role);
  const [quotes, bookings, messages] = await Promise.all([
    db.from('quote_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    db.from('bookings').select('id', { count: 'exact', head: true }).in('status', ['pending', 'awaiting_approval']),
    admin ? db.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new') : Promise.resolve({ count: 0 }),
  ]);

  const groups = [
    {
      title: 'Operación',
      items: [
        { href: '/admin', label: 'Tablero' },
        { href: '/admin/reservas', label: 'Reservas', count: bookings.count ?? 0 },
        ...(admin ? [{ href: '/admin/pagos', label: 'Pagos' }] : []),
        { href: '/admin/cotizaciones', label: 'Cotizaciones', count: quotes.count ?? 0 },
        { href: '/admin/clientes', label: 'Clientes' },
        ...(admin ? [{ href: '/admin/mensajes', label: 'Mensajes', count: messages.count ?? 0 }] : []),
      ],
    },
    {
      title: 'Agenda',
      items: [{ href: '/admin/horarios', label: 'Horarios y bloqueos' }, ...(admin ? [{ href: '/admin/servicios', label: 'Servicios' }] : [])],
    },
    {
      title: 'Contenido',
      items: [
        { href: '/admin/portafolio', label: 'Portafolio' },
        { href: '/admin/artistas', label: admin ? 'Artistas' : 'Mi perfil' },
        ...(admin
          ? [
              { href: '/admin/estilos', label: 'Estilos' },
              { href: '/admin/estudio', label: 'Fotos del estudio' },
              { href: '/admin/resenas', label: 'Reseñas' },
              { href: '/admin/preguntas', label: 'Preguntas' },
            ]
          : []),
      ],
    },
    ...(admin
      ? [
          {
            title: 'Estudio',
            items: [
              { href: '/admin/tarifas', label: 'Tarifas' },
              { href: '/admin/ajustes', label: 'Ajustes y sedes' },
              { href: '/admin/avisos', label: 'Avisos' },
              { href: '/admin/integraciones', label: 'Integraciones' },
              ...(staff.role === 'owner' ? [{ href: '/admin/equipo', label: 'Equipo' }] : []),
            ],
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-svh bg-ink text-bone lg:grid lg:grid-cols-[16rem_1fr]">
      <AdminNav groups={groups} user={{ name: staff.name, role: ROLE_LABEL[staff.role] }} />
      <main id="contenido" className="min-w-0 px-5 pb-24 pt-10 md:px-10 lg:px-14 lg:pt-14">
        {children}
      </main>
    </div>
  );
}
