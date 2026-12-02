import Story from '@/components/story/Story';
import { getAllChapters } from '@/lib/chapters';
import { SITE } from '@/lib/site';

export default function HomePage() {
  const chapters = getAllChapters();
  const intro = (
    <section className="hero" data-story-section="hero" aria-labelledby="hero-title">
      <p className="hero-kicker">Nine chapters. One rifle. Taken apart.</p>
      <h1 id="hero-title" className="hero-title">{SITE.name}</h1>
      <p className="hero-tag">{SITE.tagline}</p>
      <p className="hero-lede">
        It began in an aircraft company in 1954. It is now one of the most widely owned rifles in America. Scroll and the rifle
        on screen comes apart with the story: where it came from, how each part works, what the law says, and what comes
        next.
      </p>
      <ol className="hero-toc">
        {chapters.map((c) => (
          <li key={c.id}>
            <a href={`#${c.id}`}>
              <span className="mono">{String(c.number).padStart(2, '0')}</span> {c.title}
            </a>
          </li>
        ))}
      </ol>
      <p className="hero-scroll" aria-hidden="true">Scroll</p>
    </section>
  );
  return <Story all={chapters} shown={chapters} mode="home" intro={intro} />;
}
