import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import type { Root, Element } from 'hast';
import { SITE } from './site';

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  tags: string[];
  readingTime: number; // minutes
  cover?: string;
  isFixture: boolean;
}
export interface Post extends PostMeta {
  html: string;
  wordCount: number;
}

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');
const FIXTURE_DIR = path.join(process.cwd(), 'fixtures', 'blog');
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function tagSlug(tag: string): string {
  return tag
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function listMarkdown(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => path.join(dir, f));
  } catch {
    return [];
  }
}

/** Real posts if content/blog has any; fixtures only while it is empty. */
function sourceFiles(): { files: string[]; isFixture: boolean } {
  const real = listMarkdown(CONTENT_DIR);
  if (real.length > 0) return { files: real, isFixture: false };
  return { files: listMarkdown(FIXTURE_DIR), isFixture: true };
}

function toDate(v: unknown): string | undefined {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  if (typeof v === 'string' && DATE_RE.test(v.trim())) return v.trim();
  return undefined;
}

function countWords(md: string): number {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`\[\]()!-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

// GitHub-style sanitize schema, minus anything that could load remote content or run code.
const schema = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter(
    (t) => !['img', 'picture', 'source', 'video', 'audio', 'iframe', 'input'].includes(t),
  ),
  protocols: { ...defaultSchema.protocols, href: ['http', 'https', 'mailto'] },
};

/** Adds rel="noopener noreferrer" to external links (runs after sanitize). */
function rehypeExternalLinks() {
  const host = new URL(SITE.url).host;
  return (tree: Root) => {
    const walk = (node: Root | Element) => {
      for (const child of node.children) {
        if (child.type !== 'element') continue;
        if (child.tagName === 'a' && typeof child.properties?.href === 'string') {
          const href = child.properties.href;
          if (/^https?:\/\//i.test(href)) {
            try {
              if (new URL(href).host !== host) child.properties.rel = ['noopener', 'noreferrer'];
            } catch {
              /* ignore */
            }
          }
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

async function renderMarkdown(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    // allowDangerousHtml defaults to false: raw HTML in markdown is dropped, never passed through.
    .use(remarkRehype)
    .use(rehypeSanitize, schema)
    .use(rehypeExternalLinks)
    .use(rehypeStringify)
    .process(md);
  return String(file);
}

function parseFile(file: string, isFixture: boolean): { meta: PostMeta; content: string } | null {
  const slug = path.basename(file, '.md').toLowerCase();
  if (!SLUG_RE.test(slug)) return null;
  let parsed: matter.GrayMatterFile<string>;
  try {
    // Disable gray-matter's JS/coffee engines: frontmatter is YAML only.
    parsed = matter(fs.readFileSync(file, 'utf8'), {
      engines: {
        javascript: () => {
          throw new Error('JS frontmatter disabled');
        },
      },
    } as never);
  } catch {
    return null;
  }
  const d = parsed.data as Record<string, unknown>;
  const title = typeof d.title === 'string' ? d.title.trim() : '';
  const date = toDate(d.date);
  if (!title || !date) return null;
  const tags = Array.isArray(d.tags)
    ? d.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim())
    : [];
  const words = countWords(parsed.content);
  const rt = typeof d.readingTime === 'number' ? d.readingTime : parseInt(String(d.readingTime ?? ''), 10);
  const cover = typeof d.cover === 'string' && d.cover.startsWith('/') && !d.cover.startsWith('//') ? d.cover : undefined;
  return {
    meta: {
      slug,
      title,
      description: typeof d.description === 'string' ? d.description.trim() : '',
      date,
      updated: toDate(d.updated),
      tags,
      readingTime: Number.isFinite(rt) && rt > 0 ? rt : Math.max(1, Math.round(words / 220)),
      cover,
      isFixture,
    },
    content: parsed.content,
  };
}

export function getAllPostMeta(): PostMeta[] {
  const { files, isFixture } = sourceFiles();
  return files
    .map((f) => parseFile(f, isFixture)?.meta)
    .filter((m): m is PostMeta => !!m)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
}

export async function getPost(slug: string): Promise<Post | null> {
  if (!SLUG_RE.test(slug)) return null;
  const { files, isFixture } = sourceFiles();
  const file = files.find((f) => path.basename(f, '.md').toLowerCase() === slug);
  if (!file) return null;
  const parsed = parseFile(file, isFixture);
  if (!parsed) return null;
  return { ...parsed.meta, html: await renderMarkdown(parsed.content), wordCount: countWords(parsed.content) };
}

export function getAllTags(): { tag: string; slug: string; count: number }[] {
  const map = new Map<string, { tag: string; slug: string; count: number }>();
  for (const p of getAllPostMeta()) {
    for (const t of p.tags) {
      const s = tagSlug(t);
      if (!s) continue;
      const cur = map.get(s);
      if (cur) cur.count += 1;
      else map.set(s, { tag: t, slug: s, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getPostsByTag(slug: string): PostMeta[] {
  return getAllPostMeta().filter((p) => p.tags.some((t) => tagSlug(t) === slug));
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
