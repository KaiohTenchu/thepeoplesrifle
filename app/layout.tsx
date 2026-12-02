import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';
import JsonLd from '@/components/site/JsonLd';
import RevealObserver from '@/components/infographics/RevealObserver';
import { SITE } from '@/lib/site';
import { websiteLd } from '@/lib/jsonld';
import { HERO_RENDER, hasRender } from '@/lib/assets';
import './globals.css';

// Self-hosted at build time by next/font: no runtime requests to Google.
const display = Big_Shoulders({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display', display: 'swap' });
const sans = IBM_Plex_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

export async function generateMetadata(): Promise<Metadata> {
  const og = hasRender(HERO_RENDER) ? [{ url: HERO_RENDER, width: 2400, height: 1350, alt: `${SITE.name}: studio render of an AR-15` }] : undefined;
  return {
    metadataBase: new URL(SITE.url),
    title: { default: `${SITE.name}: ${SITE.tagline.replace(/\.$/, '')}`, template: `%s | ${SITE.name}` },
    description: SITE.description,
    applicationName: SITE.name,
    alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/rss.xml', title: `${SITE.name} blog` }] } },
    openGraph: { type: 'website', siteName: SITE.name, locale: SITE.locale, url: '/', title: SITE.name, description: SITE.description, images: og },
    twitter: { card: og ? 'summary_large_image' : 'summary', title: SITE.name, description: SITE.description, images: og?.map((o) => o.url) },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  themeColor: '#0d0f10',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <RevealObserver />
        <JsonLd data={websiteLd()} />
      </body>
    </html>
  );
}
