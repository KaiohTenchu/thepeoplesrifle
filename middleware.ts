import { NextResponse, type NextRequest } from 'next/server';

/**
 * Per-request nonce + strict Content-Security-Policy.
 * Follows the official Next.js CSP guide: the nonce is passed to Next through
 * the request headers (`x-nonce` and `Content-Security-Policy`), Next applies it
 * to its own framework/runtime scripts, and the same policy is returned to the browser.
 */
function buildCsp(nonce: string, isDev: boolean): string {
  const directives: string[] = [
    `default-src 'self'`,
    // 'strict-dynamic' lets nonce'd Next bootstrap scripts load the lazy chunks (three.js).
    // 'unsafe-eval' only in dev (React Refresh / webpack eval source maps).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? ` 'unsafe-eval'` : ''}`,
    // Stylesheets come from /_next/static (self). <style> tags must carry the nonce.
    // Dev mode injects nonce-less <style> tags for HMR, so dev alone gets 'unsafe-inline'.
    isDev ? `style-src 'self' 'unsafe-inline'` : `style-src 'self' 'nonce-${nonce}'`,
    // GLB-embedded textures are decoded through blob: URLs; small icons may be data: URIs.
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    // GLTFLoader fetches the .glb from self and embedded textures via fetch(blob:).
    `connect-src 'self' blob: data:${isDev ? ' ws: wss:' : ''}`,
    `worker-src 'self' blob:`,
    `media-src 'self'`,
    `manifest-src 'self'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `frame-src 'none'`,
    `frame-ancestors 'none'`,
    `form-action 'self'`,
    `upgrade-insecure-requests`,
  ];
  return directives.join('; ');
}

export function middleware(request: NextRequest) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const nonce = btoa(String.fromCharCode(...bytes));
  const isDev = process.env.NODE_ENV === 'development';
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|models/|renders/|favicon.ico|icon.svg).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
