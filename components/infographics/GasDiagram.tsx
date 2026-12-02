'use client';

import { useState } from 'react';

type Mode = 'di' | 'piston';

const COPY: Record<Mode, { title: string; text: string }> = {
  di: {
    title: 'Direct impingement (Stoner system)',
    text: 'Gas leaves the barrel through a small port, runs back through the gas tube and into the carrier key. It expands inside the carrier, behind the bolt. The carrier itself acts as the piston and is driven rearward.',
  },
  piston: {
    title: 'Short-stroke piston',
    text: 'Gas stays up front. It pushes a short piston in the gas block, which shoves an operating rod against the carrier. Less gas and heat reach the action, at the cost of extra parts and weight up front.',
  },
};

export default function GasDiagram() {
  const [mode, setMode] = useState<Mode>('di');
  return (
    <figure className="ig gas">
      <figcaption className="ig-label">Gas flow. Two ways to run the action</figcaption>
      <div className="seg-toggle" role="group" aria-label="Gas system type">
        <button type="button" aria-pressed={mode === 'di'} onClick={() => setMode('di')}>
          Direct impingement
        </button>
        <button type="button" aria-pressed={mode === 'piston'} onClick={() => setMode('piston')}>
          Short-stroke piston
        </button>
      </div>
      <svg className={`gas-svg is-${mode}`} viewBox="0 0 720 250" role="img" aria-label={`${COPY[mode].title} diagram`}>
        <g className="gas-parts" fill="none" stroke="#8a9399" strokeWidth="2">
          {/* upper receiver outline */}
          <rect x="40" y="112" width="270" height="92" rx="4" strokeOpacity="0.45" />
          {/* barrel */}
          <rect x="300" y="150" width="390" height="18" />
          <line x1="300" y1="159" x2="690" y2="159" strokeOpacity="0.3" strokeDasharray="4 6" />
          {/* gas port */}
          <rect x="556" y="146" width="8" height="6" fill="#b89a6a" stroke="none" />
          {/* gas block */}
          <rect x="536" y="122" width="48" height="52" />
        </g>
        {/* bolt carrier (moves) */}
        <g className="gas-carrier">
          <rect x="110" y="138" width="180" height="38" fill="#16191b" stroke="#b89a6a" strokeWidth="2" />
          <rect x="222" y="118" width="40" height="20" fill="#16191b" stroke="#b89a6a" strokeWidth="2" />
          <text x="200" y="196" textAnchor="middle" className="gas-label">bolt carrier</text>
        </g>

        {mode === 'di' ? (
          <g>
            <path className="gas-tube" d="M560 122 V96 H242 V118" fill="none" stroke="#8a9399" strokeWidth="6" strokeOpacity="0.35" />
            <path className="gas-flow" d="M560 150 V96 H242 V150" fill="none" stroke="#b89a6a" strokeWidth="2.5" strokeDasharray="6 10" />
            <path d="M232 156 H140" stroke="#b89a6a" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="400" y="86" textAnchor="middle" className="gas-label">gas tube</text>
            <text x="186" y="104" textAnchor="middle" className="gas-label">carrier key</text>
            <text x="186" y="230" textAnchor="middle" className="gas-label">gas expands inside the carrier, pushes it back</text>
          </g>
        ) : (
          <g>
            <path className="gas-flow" d="M560 150 V112" fill="none" stroke="#b89a6a" strokeWidth="2.5" strokeDasharray="6 10" />
            <g className="gas-rod">
              <rect x="528" y="98" width="30" height="20" fill="#16191b" stroke="#8a9399" strokeWidth="2" />
              <rect x="262" y="104" width="266" height="8" fill="#16191b" stroke="#8a9399" strokeWidth="2" />
            </g>
            <path d="M300 92 H250" stroke="#b89a6a" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="543" y="88" textAnchor="middle" className="gas-label">piston</text>
            <text x="400" y="134" textAnchor="middle" className="gas-label">operating rod</text>
            <text x="186" y="230" textAnchor="middle" className="gas-label">rod strikes the carrier, pushes it back</text>
          </g>
        )}
        <text x="613" y="196" textAnchor="middle" className="gas-label">gas block and port</text>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#b89a6a" />
          </marker>
        </defs>
      </svg>
      <div className="gas-detail" aria-live="polite">
        <h4>{COPY[mode].title}</h4>
        <p>{COPY[mode].text}</p>
      </div>
    </figure>
  );
}
