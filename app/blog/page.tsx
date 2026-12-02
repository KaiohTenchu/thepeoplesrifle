import type { Metadata } from 'next';
import Link from 'next/link';
import PostList from '@/components/blog/PostList';
import JsonLd from '@/components/site/JsonLd';
import { getAllPostMeta, getAllTags } from '@/lib/blog';
import { breadcrumbLd } from '@/lib/jsonld';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Short, sourced articles on AR-15 history, mechanics, law and safety.',
  alternates: { canonical: '/blog' },
};

export default function BlogIndex() {
  const posts = getAllPostMeta();
  const tags = getAllTags();
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Blog</p>
        <h1>Field notes</h1>
        <p className="lede">Short, sourced articles that go deeper than the story.</p>
      </header>
      {tags.length > 0 && (
        <ul className="tag-cloud" aria-label="Tags">
          {tags.map((t) => (
            <li key={t.slug}>
              <Link href={`/blog/tag/${t.slug}`}>
                {t.tag} <span className="mono">{t.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <PostList posts={posts} />
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }])} />
    </div>
  );
}
