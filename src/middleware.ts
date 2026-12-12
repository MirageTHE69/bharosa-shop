import { NextResponse } from 'next/server';
import { edgeAuth } from '@/lib/auth-edge';

// This installed Next.js version uses the classic `middleware.ts` convention.
// Role is read straight from the JWT (no DB call) — see src/lib/auth-edge.ts.
export default edgeAuth((req) => {
  const { pathname } = req.nextUrl;
  const role = req.auth?.user?.role;

  if (!req.auth?.user) {
    const url = req.nextUrl.clone();
    const redirectTo = pathname + url.search;
    url.pathname = '/auth/sign-in';
    url.search = '';
    url.searchParams.set('redirect', redirectTo);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith('/vendor')) {
    if (role !== 'vendor' && role !== 'admin') {
      return NextResponse.redirect(new URL('/', req.nextUrl));
    }
  }

  if (pathname.startsWith('/admin')) {
    if (role !== 'admin') {
      return NextResponse.redirect(new URL('/', req.nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/checkout', '/account/:path*', '/order/:path*', '/vendor/:path*', '/admin/:path*'],
};
