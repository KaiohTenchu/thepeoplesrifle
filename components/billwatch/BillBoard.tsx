'use client';

import { useMemo, useState } from 'react';
import type { Bill } from '@/lib/billwatch';

type Tone = 'live' | 'passed' | 'dead' | 'neutral';
const STAMP: Record<Tone, string> = { live: 'Pending', passed: 'Passed', dead: 'Dead', neutral: 'Tracking' };

export default function BillBoard({ bills, tones }: { bills: Bill[]; tones: Record<string, Tone> }) {
  const jurisdictions = useMemo(() => {
    const set = new Map<string, number>();
    for (const b of bills) set.set(b.jurisdiction, (set.get(b.jurisdiction) ?? 0) + 1);
    return [...set.entries()].sort((a, b) => (a[0] === 'Federal' ? -1 : b[0] === 'Federal' ? 1 : a[0].localeCompare(b[0])));
  }, [bills]);
  const [filter, setFilter] = useState<string>('all');
  const shown = filter === 'all' ? bills : bills.filter((b) => b.jurisdiction === filter);

  return (
    <>
      <div className="bw-filter" role="group" aria-label="Filter by jurisdiction">
        <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          All <span className="mono">{bills.length}</span>
        </button>
        {jurisdictions.map(([j, n]) => (
          <button key={j} type="button" aria-pressed={filter === j} onClick={() => setFilter(j)}>
            {j} <span className="mono">{n}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} of {bills.length} bills
      </p>
      <ol className="bw-list">
        {shown.map((b) => (
          <li key={b.id} id={b.id} className="dossier">
            <header className="dossier-head">
              <div className="dossier-id">
                <span className="dossier-juris">{b.jurisdiction}</span>
                <span className="dossier-num mono">{b.billNumber}</span>
              </div>
              <span className={`stamp stamp--${tones[b.id] ?? 'neutral'}`}>{STAMP[tones[b.id] ?? 'neutral']}</span>
            </header>
            <h2 className="dossier-title">{b.title}</h2>
            <p className="dossier-status">
              <span className="dossier-status-label">Status</span> {b.status}
            </p>
            <dl className="dossier-meta">
              {b.introduced && (
                <div>
                  <dt>Introduced</dt>
                  <dd className="mono">{b.introduced}</dd>
                </div>
              )}
              {typeof b.cosponsorCount === 'number' && (
                <div>
                  <dt>Cosponsors</dt>
                  <dd className="mono">{b.cosponsorCount}</dd>
                </div>
              )}
            </dl>
            <div className="dossier-cols">
              <div>
                <h3 className="dossier-h">What it does</h3>
                <ul className="dossier-does">
                  {b.whatItDoes.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
                {b.sponsors.length > 0 && (
                  <>
                    <h3 className="dossier-h">Sponsors</h3>
                    <ul className="dossier-sponsors">
                      {b.sponsors.map((s, i) => {
                        const label = `${s.name}${s.party || s.state ? ` (${[s.party, s.state].filter(Boolean).join('-')})` : ''}`;
                        return (
                          <li key={i}>
                            {b.officialUrl ? (
                              <a href={b.officialUrl} rel="noopener noreferrer">
                                {label}
                              </a>
                            ) : (
                              label
                            )}
                            {s.office && <span className="muted small"> {s.office}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
              <div className="dossier-against">
                <h3 className="dossier-h">The case against</h3>
                <ol>
                  {b.theCaseAgainst.map((p, i) => (
                    <li key={i}>
                      <p>{p.point}</p>
                      {p.source &&
                        (p.source.url ? (
                          <a className="small" href={p.source.url} rel="noopener noreferrer">
                            Source: {p.source.title}
                          </a>
                        ) : (
                          <span className="small muted">Source: {p.source.title}</span>
                        ))}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
            {b.officialUrl && (
              <a className="dossier-official" href={b.officialUrl} rel="noopener noreferrer">
                Read the official bill text &rarr;
              </a>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
