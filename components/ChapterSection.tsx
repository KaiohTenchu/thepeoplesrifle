import Link from 'next/link';
import type { Chapter } from '@/lib/chapters';
import {
  ADOPTION_TIMELINE,
  LAW_TIMELINE,
  ORIGINS_TIMELINE,
} from '@/lib/infographics';
import Timeline from './infographics/Timeline';
import PartsMap from './infographics/PartsMap';
import CycleWheel from './infographics/CycleWheel';
import GasDiagram from './infographics/GasDiagram';
import CaliberCards from './infographics/CaliberCards';
import FourRules from './infographics/FourRules';
import FutureFronts from './infographics/FutureFronts';

function Infographic({ id }: { id: Chapter['id'] }) {
  switch (id) {
    case 'origins':
      return <Timeline events={ORIGINS_TIMELINE} label="From aircraft alloys to a rifle: 1954 to 1959" />;
    case 'adoption':
      return <Timeline events={ADOPTION_TIMELINE} label="Into service: 1962 to 1994" />;
    case 'anatomy':
      return <PartsMap />;
    case 'cycle':
      return <CycleWheel />;
    case 'gas':
      return <GasDiagram />;
    case 'modularity':
      return <CaliberCards />;
    case 'law':
      return (
        <>
          <Timeline events={LAW_TIMELINE} label="US federal law and the courts" variant="law" />
          <p className="law-note">
            Laws vary by state and city and change often. This is general history, not legal advice. Check the current law
            where you live.
          </p>
          <Link href="/bill-watch" className="billwatch-link">
            <span className="billwatch-link-tag">Advocacy</span>
            <span>Bill Watch: the bills we are tracking, and our argument against them</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </>
      );
    case 'safety':
      return <FourRules />;
    case 'future':
      return <FutureFronts />;
  }
}

export interface NextTeaser {
  id: string;
  number: number;
  title: string;
}

export default function ChapterSection({
  chapter,
  next,
  linkMode,
  headingLevel = 2,
}: {
  chapter: Chapter;
  next: NextTeaser | null;
  linkMode: 'home' | 'pages';
  headingLevel?: 1 | 2;
}) {
  const H = headingLevel === 1 ? 'h1' : 'h2';
  const nextHref = next ? (linkMode === 'home' ? `#${next.id}` : `/chapters/${next.id}`) : linkMode === 'home' ? '/blog' : '/';
  return (
    <section id={chapter.id} className="chapter" data-story-section={chapter.id} aria-labelledby={`${chapter.id}-title`}>
      <header className="chapter-head">
        <p className="chapter-kicker">
          <span className="chapter-num">Chapter {String(chapter.number).padStart(2, '0')}</span>
          {chapter.kicker && <span className="chapter-kick">{chapter.kicker}</span>}
        </p>
        <H id={`${chapter.id}-title`} className="chapter-title">
          {linkMode === 'home' ? <Link href={`/chapters/${chapter.id}`}>{chapter.title}</Link> : chapter.title}
        </H>
        {chapter.hook && <p className="chapter-hook">{chapter.hook}</p>}
      </header>

      <div className="chapter-body">
        {chapter.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <Infographic id={chapter.id} />

      {chapter.facts.length > 0 && (
        <div className="facts">
          <h3 className="ig-label">By the numbers</h3>
          <dl className="facts-grid">
            {chapter.facts.map((f, i) => (
              <div key={i} className="fact reveal">
                <dd className="fact-value">{f.value}</dd>
                <dt className="fact-label">{f.label}</dt>
                {f.source &&
                  (f.sourceUrl ? (
                    <a className="fact-src" href={f.sourceUrl} rel="noopener noreferrer">
                      {f.source}
                    </a>
                  ) : (
                    <span className="fact-src">{f.source}</span>
                  ))}
              </div>
            ))}
          </dl>
        </div>
      )}

      {chapter.callouts.length > 0 && (
        <div className="callouts">
          {chapter.callouts.map((c, i) => (
            <aside key={i} className="callout">
              {c.title && <h4>{c.title}</h4>}
              <p>{c.text}</p>
            </aside>
          ))}
        </div>
      )}

      {chapter.openLoop && (
        <Link href={nextHref} className="openloop">
          <span className="openloop-label">{next ? `Next: Chapter ${String(next.number).padStart(2, '0')}, ${next.title}` : 'Keep reading'}</span>
          <span className="openloop-text">{chapter.openLoop}</span>
          <span className="openloop-arrow" aria-hidden="true">
            &darr;
          </span>
        </Link>
      )}

      {chapter.sources.length > 0 && (
        <details className="chapter-sources">
          <summary>Sources for this chapter ({chapter.sources.length})</summary>
          <ol>
            {chapter.sources.map((s, i) => (
              <li key={i}>
                {s.url ? (
                  <a href={s.url} rel="noopener noreferrer">
                    {s.title}
                  </a>
                ) : (
                  s.title
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
