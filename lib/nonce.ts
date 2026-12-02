import { headers } from 'next/headers';

/** Per-request CSP nonce set by middleware.ts. Reading it opts the route into dynamic rendering. */
export async function getNonce(): Promise<string | undefined> {
  const h = await headers();
  return h.get('x-nonce') ?? undefined;
}
