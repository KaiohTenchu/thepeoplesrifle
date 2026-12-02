import ChapterSection, { type NextTeaser } from '@/components/ChapterSection';
import type { Chapter } from '@/lib/chapters';
import { CHAPTER_IDS } from '@/lib/chapters';
import { MODEL_PATH, HERO_RENDER, hasModel, hasRender } from '@/lib/assets';
import StoryStage from './StoryStage';
import ScrollDriver from './ScrollDriver';
import ProgressRail from './ProgressRail';

/** Shared layout: sticky 3D stage + chapter rail + scrolling chapters. Used by / and /chapters/[id]. */
export default function Story({
  all,
  shown,
  mode,
  intro,
}: {
  all: Chapter[];
  shown: Chapter[];
  mode: 'home' | 'pages';
  intro?: React.ReactNode;
}) {
  const nextOf = (id: string): NextTeaser | null => {
    const i = CHAPTER_IDS.indexOf(id as (typeof CHAPTER_IDS)[number]);
    const n = all[i + 1];
    return n ? { id: n.id, number: n.number, title: n.title } : null;
  };
  return (
    <div className="story">
      <ScrollDriver />
      <ProgressRail items={all.map((c) => ({ id: c.id, number: c.number, title: c.title }))} mode={mode} />
      <div className="story-grid">
        <div className="stage-col">
          <StoryStage modelUrl={hasModel() ? MODEL_PATH : null} posterSrc={hasRender(HERO_RENDER) ? HERO_RENDER : null} />
        </div>
        <div className="text-col">
          {intro}
          {shown.map((c) => (
            <ChapterSection key={c.id} chapter={c} next={nextOf(c.id)} linkMode={mode} headingLevel={mode === 'pages' ? 1 : 2} />
          ))}
        </div>
      </div>
    </div>
  );
}
