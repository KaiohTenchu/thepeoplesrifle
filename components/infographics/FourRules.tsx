import { FOUR_RULES, SAFETY_EXTRAS } from '@/lib/infographics';

export default function FourRules() {
  return (
    <figure className="ig rules">
      <figcaption className="ig-label">The four rules</figcaption>
      <ol className="rules-grid">
        {FOUR_RULES.map((r) => (
          <li key={r.n} className="rule-card reveal">
            <span className="rule-n" aria-hidden="true">
              {r.n}
            </span>
            <h4>{r.title}</h4>
            <p>{r.text}</p>
          </li>
        ))}
      </ol>
      <ul className="rules-extra">
        {SAFETY_EXTRAS.map((e) => (
          <li key={e.title}>
            <h4>{e.title}</h4>
            <p>{e.text}</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}
