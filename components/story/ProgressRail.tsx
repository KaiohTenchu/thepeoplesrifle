'use client';

import { useStory } from './store';

interface RailItem {
  id: string;
  number: number;
  title: string;
}

/** Sticky chapter rail. Vertical on wide screens, a thin segmented strip on phones. */
export default function ProgressRail({ items, mode }: { items: RailItem[]; mode: 'home' | 'pages' }) {
  const active = useStory((s) => s.active);
  const progress = useStory((s) => s.progress);
  const activeIndex = items.findIndex((i) => i.id === active);

  return (
    <nav className="rail" aria-label="Chapters">
      <ol>
        {items.map((item, i) => {
          const state = i < activeIndex ? 'done' : i === activeIndex ? 'current' : 'todo';
          const href = mode === 'home' ? `#${item.id}` : `/chapters/${item.id}`;
          return (
            <li key={item.id} className={`rail-item is-${state}`}>
              <a href={href} aria-current={state === 'current' ? 'step' : undefined}>
                <span className="rail-num">{String(item.number).padStart(2, '0')}</span>
                <span className="rail-title">{item.title}</span>
                <span className="rail-bar" aria-hidden="true">
                  <span
                    className="rail-fill"
                    data-fill={state === 'done' ? 'full' : state === 'current' ? 'partial' : 'empty'}
                    ref={(el) => {
                      // Set via CSSOM (allowed by CSP), never as an inline style attribute.
                      if (el) el.style.setProperty('--fill', state === 'done' ? '1' : state === 'current' ? String(progress) : '0');
                    }}
                  />
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
