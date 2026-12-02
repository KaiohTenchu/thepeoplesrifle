import Link from 'next/link';
import { formatDate, tagSlug, type PostMeta } from '@/lib/blog';

export default function PostList({ posts }: { posts: PostMeta[] }) {
  if (posts.length === 0) return <p className="muted">No posts yet.</p>;
  return (
    <ol className="post-list">
      {posts.map((p) => (
        <li key={p.slug} className="post-card">
          <p className="post-meta mono">
            <time dateTime={p.date}>{formatDate(p.date)}</time> <span aria-hidden="true">/</span> {p.readingTime} min read
          </p>
          <h2>
            <Link href={`/blog/${p.slug}`}>{p.title}</Link>
          </h2>
          {p.description && <p>{p.description}</p>}
          {p.tags.length > 0 && (
            <ul className="tags">
              {p.tags.map((t) => (
                <li key={t}>
                  <Link href={`/blog/tag/${tagSlug(t)}`}>{t}</Link>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
