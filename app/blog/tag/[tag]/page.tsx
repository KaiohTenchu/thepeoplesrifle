import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PostList from '@/components/blog/PostList';
import JsonLd from '@/components/site/JsonLd';
import { getAllTags, getPostsByTag } from '@/lib/blog';
import { breadcrumbLd } from '@/lib/jsonld';

export const dynamicParams = false;
export function generateStaticParams() {
  return getAllTags().map((t) => ({ tag: t.slug }));
}

type Props = { params: Promise<{ tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const t = getAllTags().find((x) => x.slug === tag);
  if (!t) return {};
  return { title: `Posts tagged ${t.tag}`, description: `Articles about ${t.tag}.`, alternates: { canonical: `/blog/tag/${t.slug}` } };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const t = getAllTags().find((x) => x.slug === tag);
  if (!t) notFound();
  return (
    <div className="page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/blog">Blog</Link></li>
          <li aria-current="page">{t.tag}</li>
        </ol>
      </nav>
      <header className="page-head">
        <p className="eyebrow">Tag</p>
        <h1>{t.tag}</h1>
      </header>
      <PostList posts={getPostsByTag(t.slug)} />
      <JsonLd
        data={breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: t.tag, path: `/blog/tag/${t.slug}` },
        ])}
      />
    </div>
  );
}
