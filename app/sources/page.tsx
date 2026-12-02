import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/site/JsonLd';
import { getAllChapters } from '@/lib/chapters';
import { INFOGRAPHIC_SOURCES } from '@/lib/infographics';
import { breadcrumbLd } from '@/lib/jsonld';

export const metadata: Metadata = {
  title: 'Sources',
  description: 'Every source cited across the chapters and diagrams, in one place.',
  alternates: { canonical: '/sources' },
};

export default function SourcesPage() {
  const chapters = getAllChapters();
  const seen = new Set<string>();
  let total = 0;
  for (const c of chapters) for (const s of c.sources) if (!seen.has(s.url ?? s.title)) { seen.add(s.url ?? s.title); total++; }
  for (const s of INFOGRAPHIC_SOURCES) if (!seen.has(s.url)) { seen.add(s.url); total++; }
  return (
    <div className="page narrow">
      <header className="page-head">
        <p className="eyebrow">Sources</p>
        <h1>Where every claim comes from</h1>
        <p className="lede">{total} unique sources across nine chapters and the diagrams.</p>
      </header>
      {chapters.map((c) => (
        <section key={c.id} className="source-group">
          <h2>
            <Link href={`/chapters/${c.id}`}>
              <span className="mono">{String(c.number).padStart(2, '0')}</span> {c.title}
            </Link>
          </h2>
          {c.sources.length === 0 ? (
            <p className="muted">No sources listed yet.</p>
          ) : (
            <ol>
              {c.sources.map((s, i) => (
                <li key={i}>{s.url ? <a href={s.url} rel="noopener noreferrer">{s.title}</a> : s.title}</li>
              ))}
            </ol>
          )}
        </section>
      ))}
      <section className="source-group">
        <h2>Diagrams and timelines</h2>
        <ol>
          {INFOGRAPHIC_SOURCES.map((s) => (
            <li key={s.url}><a href={s.url} rel="noopener noreferrer">{s.title}</a></li>
          ))}
        </ol>
      </section>
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Sources', path: '/sources' }])} />
    </div>
  );
}
