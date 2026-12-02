'use client';

import { useSyncExternalStore } from 'react';

/**
 * Tiny external store shared by the scroll driver, the 3D scene, the parts map,
 * the cycle wheel and the progress rail. The scene reads it inside useFrame via
 * getStoryState() so scrolling never triggers React re-renders of the canvas.
 */
export interface StoryState {
  /** chapter id currently in view, or 'hero' */
  active: string;
  /** 0..1 progress through the active section */
  progress: number;
  /** 0..1 over the whole story */
  global: number;
  /** GLB node names to highlight + pop out (parts map hover/tap) */
  focusNodes: string[];
  /** current cycle-of-operations step, 0..7 */
  cycleStep: number;
  reducedMotion: boolean;
}

let state: StoryState = {
  active: 'hero',
  progress: 0,
  global: 0,
  focusNodes: [],
  cycleStep: 0,
  reducedMotion: false,
};

const listeners = new Set<() => void>();

export function getStoryState(): StoryState {
  return state;
}

export function setStoryState(patch: Partial<StoryState>) {
  let changed = false;
  for (const k of Object.keys(patch) as (keyof StoryState)[]) {
    if (state[k] !== patch[k]) {
      changed = true;
      break;
    }
  }
  if (!changed) return;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function subscribeStory(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const serverState = state;

export function useStory<T>(selector: (s: StoryState) => T): T {
  return useSyncExternalStore(
    subscribeStory,
    () => selector(state),
    () => selector(serverState),
  );
}
