import { CALIBERS, TWIST_RATES } from '@/lib/infographics';

export default function CaliberCards() {
  return (
    <figure className="ig calibers">
      <figcaption className="ig-label">One lower, many uppers. Common AR-15 chamberings</figcaption>
      <ul className="card-grid">
        {CALIBERS.map((c) => (
          <li key={c.name} className="spec-card reveal">
            <h4>{c.name}</h4>
            <dl className="spec-dl">
              <div>
                <dt>Introduced</dt>
                <dd>{c.year}</dd>
              </div>
              <div>
                <dt>Bullet dia.</dt>
                <dd>{c.bullet}</dd>
              </div>
            </dl>
            <p>{c.note}</p>
          </li>
        ))}
      </ul>
      <div className="twist">
        <h4 className="ig-sub">Twist rate: one turn of the rifling per N inches</h4>
        <table className="spec-table">
          <thead>
            <tr>
              <th scope="col">Twist</th>
              <th scope="col">Where you see it</th>
              <th scope="col">Why</th>
            </tr>
          </thead>
          <tbody>
            {TWIST_RATES.map((t) => (
              <tr key={t.rate}>
                <td className="mono">{t.rate}</td>
                <td>{t.era}</td>
                <td>{t.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="ig-note">
          Barrel length matters legally too. In the US a rifle barrel under 16 inches makes it a short-barrelled rifle,
          regulated under the National Firearms Act.
        </p>
      </div>
    </figure>
  );
}
