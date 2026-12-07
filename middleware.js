import { NextResponse } from 'next/server';

export function middleware(req) {
  const { pathname } = req.nextUrl;
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-tng-path', pathname);

  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const c = req.cookies.get('tng_admin')?.value;
    if (!c) {
      const url = req.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

// mọi trang (để layout gốc biết đường dẫn khi kiểm khoá web), trừ file tĩnh
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|logo.png|.*\.(?:png|jpg|svg|ico|webmanifest)$).*)'] };
