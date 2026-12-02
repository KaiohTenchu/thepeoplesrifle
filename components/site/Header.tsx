import Link from 'next/link';
import { SITE } from '@/lib/site';

const NAV = [
  { href: '/#origins', label: 'The Story' },
  { href: '/blog', label: 'Blog' },
  { href: '/bill-watch', label: 'Bill Watch' },
  { href: '/sources', label: 'Sources' },
  { href: '/about', label: 'About' },
];

export default function Header() {
  return (
    <header className="site-header">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Link href="/" className="brand" aria-label={`${SITE.name}, home`}>
        <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 3v5M12 16v5M3 12h5M16 12h5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span className="brand-name">{SITE.name}</span>
      </Link>
      <nav aria-label="Primary" className="site-nav">
        <ul>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href}>{n.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
