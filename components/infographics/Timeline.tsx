import type { TimelineEvent } from '@/lib/infographics';

export default function Timeline({ events, label, variant = 'default' }: { events: TimelineEvent[]; label: string; variant?: 'default' | 'law' }) {
  return (
    <figure className={`ig timeline timeline--${variant}`}>
      <figcaption className="ig-label">{label}</figcaption>
      <ol className="timeline-list">
        {events.map((e, i) => (
          <li key={`${e.year}-${i}`} className="timeline-item reveal">
            <span className="timeline-year">{e.year}</span>
            <span className="timeline-node" aria-hidden="true" />
            <div className="timeline-body">
              <h4>{e.title}</h4>
              <p>{e.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
