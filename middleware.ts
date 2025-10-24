import { NextRequest, NextResponse } from 'next/server';

// List of public routes that don't require authentication
const publicRoutes = ['/sign-in', '/sign-up', '/'];

// List of routes that require super admin role
const superAdminRoutes = ['/admin'];

// Static files and assets
const staticRoutes = ['_next', 'favicon.ico', 'api', 'public'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Extract path segments
  const pathSegments = pathname.split('/').filter(Boolean);
  const firstSegment = pathSegments[0];
  const secondSegment = pathSegments[1];

  // Check if this is a static route
  if (staticRoutes.some(route => pathname.startsWith(`/${route}`))) {
    return NextResponse.next();
  }

  // Extract business slug (first segment if it's not a public or admin route)
  const businessSlug = firstSegment &&
    !publicRoutes.includes(`/${firstSegment}`) &&
    !superAdminRoutes.includes(`/${firstSegment}`) &&
    !staticRoutes.includes(firstSegment)
    ? firstSegment
    : null;

  const isBusinessRoute = !!businessSlug;

  // Handle root path
  if (pathname === '/') {
    // If user has a business slug cookie, redirect to their dashboard
    const userBusinessSlug = request.cookies.get('jokas_business_slug')?.value;
    const userRole = request.cookies.get('jokas_user_role')?.value;
    const token = request.cookies.get('jokas_access_token')?.value;

    if (token && userBusinessSlug) {
      return NextResponse.redirect(new URL(`/${userBusinessSlug}/dashboard`, request.url));
    } else if (token && userRole === 'super_admin') {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Check if current path is public
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    // If user is already authenticated, redirect to appropriate dashboard
    const token = request.cookies.get('jokas_access_token')?.value;
    if (token) {
      const redirectUrl = getDashboardRedirectUrl(request, pathname);
      return NextResponse.redirect(new URL(redirectUrl, request.url));
    }
    return NextResponse.next();
  }

  // Check if this is a super admin route
  if (superAdminRoutes.some(route => pathname.startsWith(route))) {
    const token = request.cookies.get('jokas_access_token')?.value;
    const userRole = request.cookies.get('jokas_user_role')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/sign-in', request.url));
    }

    if (userRole !== 'super_admin') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

    return NextResponse.next();
  }

  // For business routes, check authentication and business access
  if (isBusinessRoute) {
    const token = request.cookies.get('jokas_access_token')?.value;
    const userBusinessSlug = request.cookies.get('jokas_business_slug')?.value;
    const userRole = request.cookies.get('jokas_user_role')?.value;

    if (!token) {
      // Redirect to sign-in with business slug in query
      const signInUrl = new URL('/sign-in', request.url);
      signInUrl.searchParams.set('business', businessSlug!);
      signInUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(signInUrl);
    }

    // Check if user is super admin (can access any business)
    if (userRole !== 'super_admin') {
      // Check if user has access to this specific business
      if (userBusinessSlug !== businessSlug) {
        return NextResponse.redirect(new URL('/unauthorized', request.url));
      }
    }

    // Add business slug to headers for client-side access
    const response = NextResponse.next();
    response.headers.set('x-business-slug', businessSlug!);
    return response;
  }

  // Default: allow access
  return NextResponse.next();
}

function getDashboardRedirectUrl(request: NextRequest, currentPath: string): string {
  const businessSlug = request.cookies.get('jokas_business_slug')?.value;
  const userRole = request.cookies.get('jokas_user_role')?.value;

  if (businessSlug) {
    return `/${businessSlug}/dashboard`;
  }

  if (userRole === 'super_admin') {
    return '/admin/dashboard';
  }

  return '/';
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};