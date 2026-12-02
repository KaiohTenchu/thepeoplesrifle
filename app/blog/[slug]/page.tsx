import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/site/JsonLd';
import { formatDate, getAllPostMeta, getPost, tagSlug } from '@/lib/blog';
import { articleLd, breadcrumbLd } from '@/lib/jsonld';
import { HERO_RENDER, hasRender } from '@/lib/assets';

export const dynamicParams = false;
export function generateStaticParams() {
  return getAllPostMeta().map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

function ogImage(cover?: string) {
  if (cover && hasRender(cover)) return cover;
  return hasRender(HERO_RENDER) ? HERO_RENDER : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const img = ogImage(post.cover);
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      url: `/blog/${post.slug}`,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      tags: post.tags,
      images: img ? [img] : undefined,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  const all = getAllPostMeta();
  const i = all.findIndex((p) => p.slug === post.slug);
  const newer = i > 0 ? all[i - 1] : null;
  const older = i < all.length - 1 ? all[i + 1] : null;
  return (
    <article className="page post">
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/blog">Blog</Link></li>
          <li aria-current="page">{post.title}</li>
        </ol>
      </nav>
      <header className="page-head">
        <p className="post-meta mono">
          <time dateTime={post.date}>{formatDate(post.date)}</time> <span aria-hidden="true">/</span> {post.readingTime} min read
        </p>
        <h1>{post.title}</h1>
        {post.description && <p className="lede">{post.description}</p>}
        {post.tags.length > 0 && (
          <ul className="tags">
            {post.tags.map((t) => (
              <li key={t}>
                <Link href={`/blog/tag/${tagSlug(t)}`}>{t}</Link>
              </li>
            ))}
          </ul>
        )}
      </header>
      {/* HTML produced by remark/rehype with raw HTML disabled and rehype-sanitize applied (lib/blog.ts). */}
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
      <nav className="post-nav" aria-label="More posts">
        {older ? <Link href={`/blog/${older.slug}`}>&larr; {older.title}</Link> : <span />}
        {newer ? <Link href={`/blog/${newer.slug}`}>{newer.title} &rarr;</Link> : <span />}
      </nav>
      <JsonLd
        data={[
          articleLd({
            title: post.title,
            description: post.description,
            path: `/blog/${post.slug}`,
            datePublished: post.date,
            dateModified: post.updated,
            image: ogImage(post.cover),
            keywords: post.tags,
            wordCount: post.wordCount,
          }),
          breadcrumbLd([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: post.title, path: `/blog/${post.slug}` },
          ]),
        ]}
      />
    </article>
  );
}
