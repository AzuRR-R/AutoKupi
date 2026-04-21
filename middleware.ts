// Middleware for auth protection
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

export async function middleware(request: NextRequest) {
  const noStoreValue = 'no-store, no-cache, must-revalidate';
  const setNoStoreHeaders = (response: NextResponse) => {
    response.headers.set('Cache-Control', noStoreValue);
    return response;
  };

  let supabaseResponse = setNoStoreHeaders(
    NextResponse.next({
      request,
    })
  );

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }: CookieToSet) => request.cookies.set(name, value));
          supabaseResponse = setNoStoreHeaders(
            NextResponse.next({
              request,
            })
          );
          cookiesToSet.forEach(({ name, value, options }: CookieToSet) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session if expired
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protect /admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/sign-in';
      url.searchParams.set('redirect', request.nextUrl.pathname);
      return setNoStoreHeaders(NextResponse.redirect(url));
    }
  }

  // Protect /post, /my, and /messages routes (require authentication)
  if (
    request.nextUrl.pathname.startsWith('/post') ||
    request.nextUrl.pathname.startsWith('/my') ||
    request.nextUrl.pathname.startsWith('/messages')
  ) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/sign-in';
      url.searchParams.set('redirect', request.nextUrl.pathname);
      return setNoStoreHeaders(NextResponse.redirect(url));
    }
  }

  // Redirect to admin if already logged in and trying to access login
  if (request.nextUrl.pathname === '/login' && user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return setNoStoreHeaders(NextResponse.redirect(url));
  }

  // Redirect authenticated users away from sign-in/sign-up
  if (
    (request.nextUrl.pathname === '/sign-in' || request.nextUrl.pathname === '/sign-up') &&
    user
  ) {
    const url = request.nextUrl.clone();
    const redirectTarget = request.nextUrl.searchParams.get('redirect');
    if (redirectTarget && redirectTarget.startsWith('/') && !redirectTarget.startsWith('//')) {
      url.pathname = redirectTarget;
      url.search = '';
    } else {
      url.pathname = '/';
      url.search = '';
    }
    return setNoStoreHeaders(NextResponse.redirect(url));
  }

  // Redirect to admin if already logged in and trying to access setup
  if (request.nextUrl.pathname === '/setup' && user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return setNoStoreHeaders(NextResponse.redirect(url));
  }

  return setNoStoreHeaders(supabaseResponse);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
