import fs from 'node:fs';
import path from 'node:path';
import { safeHttpUrl } from './site';

export const CHAPTER_IDS = [
  'origins',
  'adoption',
  'anatomy',
  'cycle',
  'gas',
  'modularity',
  'law',
  'safety',
  'future',
] as const;

export type ChapterId = (typeof CHAPTER_IDS)[number];

export interface Fact {
  label: string;
  value: string;
  source?: string;
  sourceUrl?: string | null;
}
export interface Callout {
  title?: string;
  text: string;
}
export interface Source {
  title: string;
  url: string | null;
}
export interface Chapter {
  id: ChapterId;
  number: number;
  title: string;
  kicker: string;
  hook: string;
  body: string[];
  facts: Fact[];
  callouts: Callout[];
  openLoop: string;
  sources: Source[];
  /** true when loaded from fixtures/ because the real content file is missing */
  isFixture: boolean;
}

const CONTENT_DIR = path.join(process.cwd(), 'content', 'chapters');
const FIXTURE_DIR = path.join(process.cwd(), 'fixtures', 'chapters');

export function isChapterId(v: string): v is ChapterId {
  return (CHAPTER_IDS as readonly string[]).includes(v);
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v.trim() : fallback);

function normalizeFact(raw: unknown): Fact | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const label = str(r.label);
  const value = typeof r.value === 'number' ? String(r.value) : str(r.value);
  if (!label || !value) return null;
  // `source` may be a title, a URL, or an object {title,url}.
  let source = '';
  let sourceUrl: string | null = null;
  if (typeof r.source === 'string') {
    sourceUrl = safeHttpUrl(r.source);
    source = sourceUrl ? new URL(sourceUrl).hostname.replace(/^www\./, '') : r.source.trim();
  } else if (r.source && typeof r.source === 'object') {
    const s = r.source as Record<string, unknown>;
    source = str(s.title);
    sourceUrl = safeHttpUrl(s.url);
  }
  return { label, value, source: source || undefined, sourceUrl };
}

function normalizeCallout(raw: unknown): Callout | null {
  if (typeof raw === 'string') return raw.trim() ? { text: raw.trim() } : null;
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const text = str(r.text) || str(r.body) || str(r.value) || str(r.content);
  if (!text) return null;
  const title = str(r.title) || str(r.label) || str(r.heading) || undefined;
  return { title, text };
}

function normalizeSource(raw: unknown): Source | null {
  if (typeof raw === 'string') {
    const url = safeHttpUrl(raw);
    return { title: url ? new URL(url).hostname : raw.trim(), url };
  }
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const url = safeHttpUrl(r.url);
  const title = str(r.title) || str(r.name) || (url ? new URL(url).hostname : '');
  if (!title) return null;
  return { title, url };
}

function normalizeChapter(id: ChapterId, raw: unknown, isFixture: boolean): Chapter {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const index = CHAPTER_IDS.indexOf(id);
  const body = Array.isArray(r.body)
    ? r.body.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).map((p) => p.trim())
    : typeof r.body === 'string'
      ? r.body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
      : [];
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    id,
    number: typeof r.number === 'number' ? r.number : index + 1,
    title: str(r.title, id),
    // drop a redundant "Chapter 4:" prefix; the section already shows the number
    kicker: str(r.kicker).replace(/^chapter\s*\d+\s*[:.\-]\s*/i, ''),
    hook: str(r.hook),
    body,
    facts: arr(r.facts).map(normalizeFact).filter((f): f is Fact => f !== null),
    callouts: arr(r.callouts).map(normalizeCallout).filter((c): c is Callout => c !== null),
    openLoop: str(r.openLoop),
    sources: arr(r.sources).map(normalizeSource).filter((s): s is Source => s !== null),
    isFixture,
  };
}

function readJson(file: string): unknown | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/** Real content first; falls back per chapter to fixtures/ only if the real file is missing or invalid. */
export function getChapter(id: ChapterId): Chapter {
  const real = readJson(path.join(CONTENT_DIR, `${id}.json`));
  if (real !== undefined) return normalizeChapter(id, real, false);
  const fixture = readJson(path.join(FIXTURE_DIR, `${id}.json`));
  return normalizeChapter(id, fixture ?? { title: id }, true);
}

export function getAllChapters(): Chapter[] {
  return CHAPTER_IDS.map(getChapter);
}
