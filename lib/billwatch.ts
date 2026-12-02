import fs from 'node:fs';
import path from 'node:path';
import { safeHttpUrl } from './site';

export interface Sponsor {
  name: string;
  office: string;
  party: string;
  state: string;
}
export interface CasePoint {
  point: string;
  source: { title: string; url: string | null } | null;
}
export interface Bill {
  id: string;
  jurisdiction: string;
  billNumber: string;
  title: string;
  status: string;
  introduced: string;
  sponsors: Sponsor[];
  cosponsorCount?: number;
  whatItDoes: string[];
  theCaseAgainst: CasePoint[];
  officialUrl: string | null;
}
export interface BillWatch {
  updated: string;
  bills: Bill[];
  isFixture: boolean;
}

const REAL = path.join(process.cwd(), 'content', 'billwatch.json');
const FIXTURE = path.join(process.cwd(), 'fixtures', 'billwatch.json');

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

function normSponsor(raw: unknown): Sponsor | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = str(r.name);
  if (!name) return null;
  return { name, office: str(r.office), party: str(r.party), state: str(r.state) };
}

function normPoint(raw: unknown): CasePoint | null {
  if (typeof raw === 'string') return raw.trim() ? { point: raw.trim(), source: null } : null;
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const point = str(r.point);
  if (!point) return null;
  let source: CasePoint['source'] = null;
  if (r.source && typeof r.source === 'object') {
    const s = r.source as Record<string, unknown>;
    const url = safeHttpUrl(s.url);
    const title = str(s.title) || (url ? new URL(url).hostname : '');
    if (title) source = { title, url };
  }
  return { point, source };
}

function normBill(raw: unknown, i: number): Bill | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const title = str(r.title);
  if (!title) return null;
  const id = (str(r.id) || `bill-${i + 1}`).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const cc = typeof r.cosponsorCount === 'number' && Number.isFinite(r.cosponsorCount) ? r.cosponsorCount : undefined;
  return {
    id,
    jurisdiction: str(r.jurisdiction) || 'Unspecified',
    billNumber: str(r.billNumber),
    title,
    status: str(r.status) || 'Unknown',
    introduced: str(r.introduced),
    sponsors: arr(r.sponsors).map(normSponsor).filter((s): s is Sponsor => !!s),
    cosponsorCount: cc,
    whatItDoes: arr(r.whatItDoes).map(str).filter(Boolean),
    theCaseAgainst: arr(r.theCaseAgainst).map(normPoint).filter((p): p is CasePoint => !!p),
    officialUrl: safeHttpUrl(r.officialUrl),
  };
}

function read(file: string): unknown | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/** content/billwatch.json when present and valid, otherwise the fixture. */
export function getBillWatch(): BillWatch {
  const real = read(REAL);
  const isFixture = real === undefined;
  const data = (real ?? read(FIXTURE) ?? {}) as Record<string, unknown>;
  return {
    updated: str(data.updated),
    bills: arr(data.bills).map(normBill).filter((b): b is Bill => !!b),
    isFixture,
  };
}

/** Maps free-text status to a stamp tone. */
export function statusTone(status: string): 'live' | 'passed' | 'dead' | 'neutral' {
  const s = status.toLowerCase();
  if (/(signed|enacted|law|passed|chaptered|effective)/.test(s)) return 'passed';
  if (/(dead|failed|vetoed|withdrawn|died|tabled|expired)/.test(s)) return 'dead';
  if (/(introduced|committee|referred|pending|hearing|floor|calendar|reported|engrossed)/.test(s)) return 'live';
  return 'neutral';
}
