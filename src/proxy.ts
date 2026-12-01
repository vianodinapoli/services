import { NextResponse, type NextRequest } from 'next/server';
import { lerPermissoes, podeAbrir } from './lib/permissoes';

export function proxy(req: NextRequest) {
  const token = req.cookies.get('token')?.value;
  const { pathname } = req.nextUrl;

  if (pathname === '/login') {
    if (token) return NextResponse.redirect(new URL('/', req.url));
    return NextResponse.next();
  }

  if (!token) return NextResponse.redirect(new URL('/login', req.url));

  // Só se mostram as páginas atribuídas (o servidor também as recusa)
  if (!podeAbrir(lerPermissoes(req.cookies.get('user')?.value), pathname)) {
    return NextResponse.rewrite(new URL('/sem-acesso', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
