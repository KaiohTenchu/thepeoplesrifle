import type { Metadata } from 'next';
import JsonLd from '@/components/site/JsonLd';
import { breadcrumbLd } from '@/lib/jsonld';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About and content policy',
  description: `Why ${SITE.name} exists, and what it will never publish.`,
  alternates: { canonical: '/about' },
};

const NEVER = [
  'Instructions for converting any firearm to fully automatic fire.',
  'Auto sears, lightning links, or any drop-in or homemade automatic device.',
  'How to build, use or tune bump-fire, forced-reset or similar rapid-fire devices.',
  'Drilling, milling, jigging or finishing unfinished ("80%") receivers.',
  'Homemade suppressors, solvent-trap conversions or any other NFA item.',
  'Step-by-step manufacturing, gunsmithing or modification instructions of any kind.',
  'Ways to get around any federal, state or local law.',
];

export default function AboutPage() {
  return (
    <div className="page narrow">
      <header className="page-head">
        <p className="eyebrow">About</p>
        <h1>What this site is for</h1>
        <p className="lede">{SITE.tagline} History, mechanics, law and safety, at the level of a museum exhibit or an encyclopedia.</p>
      </header>
      <div className="prose">
        <h2>The mission</h2>
        <p>
          The AR-15 is in the news constantly and understood rarely. This site explains it plainly: where the design came
          from, how its parts work together, how the law around it developed, and where it is heading. Every factual claim is
          tied to a source you can check, listed with each chapter and on the <a href="/sources">sources page</a>.
        </p>
        <p>
          The story and the blog are education. The one exception is <a href="/bill-watch">Bill Watch</a>, which is clearly
          labelled as advocacy: it is our argument, with its sources shown.
        </p>
        <h2>Content policy: what we will never publish</h2>
        <ul>
          {NEVER.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p>
          The fire control group is described as semi-automatic only: one shot per pull of the trigger. Where a topic touches
          the law, we describe what the law is and where it came from, not how to avoid it. Laws vary by place and change often.
          Check the current law where you live.
        </p>
        <h2>Privacy</h2>
        <p>
          No cookies, no analytics, no trackers, no third-party scripts, no forms. Fonts and 3D files are served from this
          site. There is nothing to opt out of.
        </p>
        <h2>Corrections</h2>
        <p>
          Found an error? Security issues and corrections can be reported through the contact in{' '}
          <a href="/.well-known/security.txt">security.txt</a>.
        </p>
      </div>
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }])} />
    </div>
  );
}
