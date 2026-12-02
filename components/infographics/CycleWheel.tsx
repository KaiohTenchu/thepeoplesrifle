'use client';

import { useEffect, useState } from 'react';
import { CYCLE_STEPS } from '@/lib/infographics';
import { getStoryState, setStoryState, useStory } from '@/components/story/store';

const SIZE = 340;
const C = SIZE / 2;
const R_OUT = 150;
const R_IN = 96;
const STEP_MS = 1500;

function polar(r: number, a: number): [number, number] {
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function segmentPath(i: number, n: number): string {
  const gap = 0.025;
  const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2 + gap;
  const a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2 - gap;
  const [x0, y0] = polar(R_OUT, a0);
  const [x1, y1] = polar(R_OUT, a1);
  const [x2, y2] = polar(R_IN, a1);
  const [x3, y3] = polar(R_IN, a0);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${R_OUT} ${R_OUT} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} A${R_IN} ${R_IN} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
}

/** 8-step cycle of operations. Auto-advances while the chapter is on screen; drives the 3D bolt carrier. */
export default function CycleWheel() {
  const step = useStory((s) => s.cycleStep);
  const active = useStory((s) => s.active);
  const reduced = useStory((s) => s.reducedMotion);
  const [playing, setPlaying] = useState(true);
  const n = CYCLE_STEPS.length;
  const autoplay = playing && !reduced && active === 'cycle';

  useEffect(() => {
    if (!autoplay) return;
    const id = window.setInterval(() => {
      setStoryState({ cycleStep: (getStoryState().cycleStep + 1) % n });
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [autoplay, n]);

  const select = (i: number) => {
    setPlaying(false);
    setStoryState({ cycleStep: i });
  };

  const current = CYCLE_STEPS[step % n];

  return (
    <figure className="ig cycle">
      <figcaption className="ig-label">Cycle of operations. Eight steps, every shot</figcaption>
      <div className="cycle-wrap">
        <svg className="cycle-svg" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="Cycle of operations wheel">
          <circle cx={C} cy={C} r={R_IN - 14} fill="none" stroke="#8a9399" strokeOpacity="0.25" strokeDasharray="2 6" />
          {CYCLE_STEPS.map((s, i) => {
            const mid = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
            const [lx, ly] = polar((R_OUT + R_IN) / 2, mid);
            const on = i === step % n;
            return (
              <g
                key={s.name}
                className={`cycle-seg${on ? ' is-on' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={`Step ${i + 1}: ${s.name}`}
                onClick={() => select(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    select(i);
                  }
                }}
              >
                <path d={segmentPath(i, n)} />
                <text x={lx} y={ly - 6} textAnchor="middle" className="cycle-n">
                  {String(i + 1).padStart(2, '0')}
                </text>
                <text x={lx} y={ly + 10} textAnchor="middle" className="cycle-t">
                  {s.name}
                </text>
              </g>
            );
          })}
          <text x={C} y={C - 4} textAnchor="middle" className="cycle-center-n">
            {String((step % n) + 1).padStart(2, '0')}
          </text>
          <text x={C} y={C + 20} textAnchor="middle" className="cycle-center-t">
            of 08
          </text>
        </svg>
        <div className="cycle-detail" aria-live="polite">
          <h4>{current.name}</h4>
          <p>{current.text}</p>
          <div className="cycle-controls">
            <button type="button" className="btn-ghost" onClick={() => select((step - 1 + n) % n)} aria-label="Previous step">
              Prev
            </button>
            {!reduced && (
              <button type="button" className="btn-ghost" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
                {playing ? 'Pause' : 'Play'}
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={() => select((step + 1) % n)} aria-label="Next step">
              Next
            </button>
          </div>
        </div>
      </div>
    </figure>
  );
}

