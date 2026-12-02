'use client';

import { useEffect } from 'react';
import { setStoryState } from './store';

/**
 * One scroll listener for the whole story. Finds every [data-story-section]
 * element, works out which one crosses the reading line (45% down the viewport)
 * and how far through it we are, and publishes that to the story store.
 */
export default function ScrollDriver() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => setStoryState({ reducedMotion: mq.matches });
    applyMotion();
    mq.addEventListener('change', applyMotion);

    let raf = 0;
    const measure = () => {
      raf = 0;
      const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-story-section]'));
      if (sections.length === 0) return;
      const line = window.innerHeight * 0.45;
      let idx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= line) idx = i;
      }
      const rect = sections[idx].getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (line - rect.top) / Math.max(1, rect.height)));
      setStoryState({
        active: sections[idx].dataset.storySection || 'hero',
        progress: Math.round(progress * 1000) / 1000,
        global: Math.round(((idx + progress) / sections.length) * 1000) / 1000,
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      mq.removeEventListener('change', applyMotion);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
