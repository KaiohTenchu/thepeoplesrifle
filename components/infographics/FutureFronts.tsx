import { FUTURE_FRONTS } from '@/lib/infographics';

export default function FutureFronts() {
  return (
    <figure className="ig future">
      <figcaption className="ig-label">Five fronts to watch</figcaption>
      <ol className="future-list">
        {FUTURE_FRONTS.map((f, i) => (
          <li key={f.title} className="future-item reveal">
            <span className="future-n">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h4>{f.title}</h4>
              <p>{f.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
