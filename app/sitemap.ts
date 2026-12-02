import type { MetadataRoute } from 'next';
import { CHAPTER_IDS } from '@/lib/chapters';
import { getAllPostMeta, getAllTags } from '@/lib/blog';
import { absoluteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPostMeta();
  const latest = posts[0]?.date;
  return [
    { url: absoluteUrl('/'), changeFrequency: 'monthly', priority: 1 },
    ...CHAPTER_IDS.map((id) => ({ url: absoluteUrl(`/chapters/${id}`), changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: absoluteUrl('/blog'), lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updated ?? p.date, changeFrequency: 'yearly' as const, priority: 0.7 })),
    ...getAllTags().map((t) => ({ url: absoluteUrl(`/blog/tag/${t.slug}`), changeFrequency: 'weekly' as const, priority: 0.4 })),
    { url: absoluteUrl('/bill-watch'), changeFrequency: 'weekly', priority: 0.6 },
    { url: absoluteUrl('/sources'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/about'), changeFrequency: 'yearly', priority: 0.4 },
  ];
}
