import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/** Renueva la sesión del panel y protege /admin. El permiso por rol lo aplica RLS en la base. */
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) req.cookies.set(name, value);
        res = NextResponse.next({ request: req });
        for (const { name, value, options } of list) res.cookies.set(name, value, options);
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = req.nextUrl.pathname;
  const open = path === '/admin/entrar' || path === '/admin/acceso';
  if (!user && !open) {
    const to = req.nextUrl.clone();
    to.pathname = '/admin/entrar';
    to.search = path !== '/admin' ? `?siguiente=${encodeURIComponent(path)}` : '';
    return NextResponse.redirect(to);
  }
  if (user && path === '/admin/entrar') {
    const to = req.nextUrl.clone();
    to.pathname = '/admin';
    to.search = '';
    return NextResponse.redirect(to);
  }
  res.headers.set('Cache-Control', 'private, no-store');
  return res;
}

export const config = { matcher: ['/admin', '/admin/:path*'] };
