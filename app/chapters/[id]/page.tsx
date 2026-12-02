import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Story from '@/components/story/Story';
import JsonLd from '@/components/site/JsonLd';
import { CHAPTER_IDS, getAllChapters, getChapter, isChapterId } from '@/lib/chapters';
import { articleLd, breadcrumbLd } from '@/lib/jsonld';
import { EXPLODED_RENDER, HERO_RENDER, hasRender } from '@/lib/assets';

export const dynamicParams = false;
export function generateStaticParams() {
  return CHAPTER_IDS.map((id) => ({ id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isChapterId(id)) return {};
  const c = getChapter(id);
  const img = id === 'anatomy' && hasRender(EXPLODED_RENDER) ? EXPLODED_RENDER : hasRender(HERO_RENDER) ? HERO_RENDER : null;
  return {
    title: `Chapter ${c.number}: ${c.title}`,
    description: c.hook || c.body[0]?.slice(0, 160),
    alternates: { canonical: `/chapters/${id}` },
    openGraph: { type: 'article', url: `/chapters/${id}`, title: c.title, description: c.hook, images: img ? [img] : undefined },
  };
}

export default async function ChapterPage({ params }: Props) {
  const { id } = await params;
  if (!isChapterId(id)) notFound();
  const all = getAllChapters();
  const c = all.find((x) => x.id === id)!;
  const i = CHAPTER_IDS.indexOf(id);
  const prev = i > 0 ? all[i - 1] : null;
  const intro = (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><Link href="/">Home</Link></li>
        <li><Link href={`/#${id}`}>The Story</Link></li>
        <li aria-current="page">Chapter {String(c.number).padStart(2, '0')}</li>
      </ol>
      {prev && (
        <Link className="crumbs-prev" href={`/chapters/${prev.id}`}>
          &larr; {prev.title}
        </Link>
      )}
    </nav>
  );
  return (
    <>
      <Story all={all} shown={[c]} mode="pages" intro={intro} />
      <JsonLd
        data={[
          articleLd({ title: c.title, description: c.hook, path: `/chapters/${id}`, datePublished: '2026-12-02', image: hasRender(HERO_RENDER) ? HERO_RENDER : null }),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'The Story', path: '/' },
            { name: c.title, path: `/chapters/${id}` },
          ]),
        ]}
      />
    </>
  );
}
