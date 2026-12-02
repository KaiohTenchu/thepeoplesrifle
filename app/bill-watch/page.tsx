import type { Metadata } from 'next';
import Link from 'next/link';
import BillBoard from '@/components/billwatch/BillBoard';
import JsonLd from '@/components/site/JsonLd';
import { getBillWatch, statusTone } from '@/lib/billwatch';
import { breadcrumbLd } from '@/lib/jsonld';
import { formatDate } from '@/lib/blog';

export const metadata: Metadata = {
  title: 'Bill Watch',
  description: 'Advocacy: the firearm bills we are tracking, what they do, and our sourced case against them.',
  alternates: { canonical: '/bill-watch' },
};

export default function BillWatchPage() {
  const data = getBillWatch();
  const tones = Object.fromEntries(data.bills.map((b) => [b.id, statusTone(b.status)]));
  return (
    <div className="page bw">
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li aria-current="page">Bill Watch</li>
        </ol>
      </nav>
      <p className="advocacy-banner" role="note">
        <strong>Advocacy.</strong> The rest of this site is education; this page is our argument.
      </p>
      <header className="page-head">
        <p className="eyebrow">Bill Watch</p>
        <h1>Bills on the table</h1>
        <p className="lede">
          What each bill does, who sponsored it, where it stands, and why we oppose it. Every argument links to its source,
          and every bill links to its official page so you can read it yourself.
        </p>
        {data.updated && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) && (
          <p className="post-meta mono">Updated <time dateTime={data.updated}>{formatDate(data.updated)}</time></p>
        )}
      </header>
      {data.bills.length === 0 ? <p className="muted">No bills listed right now.</p> : <BillBoard bills={data.bills} tones={tones} />}
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Bill Watch', path: '/bill-watch' }])} />
    </div>
  );
}
