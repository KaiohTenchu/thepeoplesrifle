'use client';

import { useEffect, useState } from 'react';
import { PARTS } from '@/lib/infographics';
import { setStoryState, useStory } from '@/components/story/store';

/**
 * Parts map tied to the 3D model. Hover (desktop) previews a part; tap or click
 * selects it. The selected/previewed part's GLB nodes are highlighted and popped
 * out of the exploded rifle via the story store.
 */
export default function PartsMap() {
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const active = useStory((s) => s.active);
  const shown = hover ?? selected;
  const part = PARTS.find((p) => p.key === shown) ?? null;

  useEffect(() => {
    setStoryState({ focusNodes: part ? part.nodes : [] });
  }, [part]);

  // Leaving the anatomy chapter releases the highlighted part.
  useEffect(() => {
    if (active !== 'anatomy') {
      setSelected(null);
      setHover(null);
    }
  }, [active]);

  useEffect(() => () => setStoryState({ focusNodes: [] }), []);

  return (
    <figure className="ig parts">
      <figcaption className="ig-label">Parts map. Hover or tap a part to find it on the rifle</figcaption>
      <ol className="parts-list">
        {PARTS.map((p, i) => (
          <li key={p.key}>
            <button
              type="button"
              className="parts-btn"
              aria-pressed={selected === p.key}
              data-shown={shown === p.key ? 'true' : undefined}
              onMouseEnter={() => setHover(p.key)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.key)}
              onBlur={() => setHover(null)}
              onClick={() => setSelected((cur) => (cur === p.key ? null : p.key))}
            >
              <span className="parts-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="parts-name">{p.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="parts-detail" aria-live="polite">
        {part ? (
          <>
            <h4>{part.name}</h4>
            <p>{part.text}</p>
          </>
        ) : (
          <p className="muted">Pick a part. The rifle pulls it out of the stack and lights it up.</p>
        )}
      </div>
    </figure>
  );
}
