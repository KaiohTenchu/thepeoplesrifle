'use client';

import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import RifleSilhouette from './RifleSilhouette';
import { useStory } from './store';

// three.js + r3f are code-split and only fetched in the browser, after first paint.
const Scene3D = dynamic(() => import('./Scene3D'), { ssr: false, loading: () => null });

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class StageBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const CAPTIONS: Record<string, string> = {
  hero: 'Scroll to take it apart',
  origins: 'The original layout',
  adoption: 'Service rifle to sporter',
  anatomy: 'Exploded view. Tap a part name to isolate it',
  cycle: 'Bolt carrier group in motion',
  gas: 'Gas block, tube and carrier',
  modularity: 'Upper and lower separate',
  law: 'Same rifle, many rulebooks',
  safety: 'Muzzle and trigger',
  future: 'Optics rail and muzzle',
};

export default function StoryStage({ modelUrl, posterSrc }: { modelUrl: string | null; posterSrc: string | null }) {
  const [mode, setMode] = useState<'pending' | '3d' | 'poster'>('pending');
  const [ready, setReady] = useState(false);
  const active = useStory((s) => s.active);
  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setMode('poster'), []);

  useEffect(() => {
    setMode(hasWebGL() ? '3d' : 'poster');
  }, []);

  return (
    <div className="stage" data-mode={mode} data-ready={ready ? 'true' : 'false'}>
      <div className="stage-poster" aria-hidden={mode === '3d' && ready ? 'true' : undefined}>
        {posterSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={posterSrc} alt="Studio render of an AR-15 style rifle on a dark background" width={2400} height={1350} />
        ) : (
          <RifleSilhouette className="stage-silhouette" />
        )}
      </div>
      {mode === '3d' && (
        <StageBoundary onError={onError}>
          <Scene3D modelUrl={modelUrl} onReady={onReady} />
        </StageBoundary>
      )}
      <p className="stage-caption" aria-live="polite">
        <span className="stage-dot" aria-hidden="true" />
        {CAPTIONS[active] ?? ''}
      </p>
    </div>
  );
}
