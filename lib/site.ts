/**
 * Brand lives here. Change these constants to rename the site everywhere
 * (metadata, header, footer, OG, JSON-LD, RSS, security.txt).
 */
export const SITE = {
  name: "The People's Rifle",
  shortName: "People's Rifle",
  tagline: "America's most popular rifle, explained.",
  description:
    "America's most popular rifle, explained. An educational guide to the AR-15: where it came from, how every part works, the law around it, and where it is going.",
  // Set SITE_URL in the deployment environment. Used for canonical URLs, sitemap, RSS and JSON-LD.
  url: (process.env.SITE_URL || 'https://thepeoplesrifle.com').replace(/\/+$/, ''),
  locale: 'en_US',
  securityContact: process.env.SECURITY_CONTACT || 'mailto:security@thepeoplesrifle.com',
} as const;

export function absoluteUrl(path = '/'): string {
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Only allow http(s) links from content files. Anything else renders as plain text. */
export function safeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
