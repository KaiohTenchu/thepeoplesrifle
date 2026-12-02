import Link from 'next/link';
import { SITE } from '@/lib/site';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <p className="footer-brand">{SITE.name}</p>
          <p className="footer-tag">{SITE.tagline}</p>
          <p className="muted small">
            Educational content only. History, mechanics and law at an encyclopedic level. No manufacturing, conversion or
            modification instructions, ever. Laws vary by place and change often: check yours.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="footer-links">
            <li><Link href="/">The Story</Link></li>
            <li><Link href="/blog">Blog</Link></li>
            <li><Link href="/bill-watch">Bill Watch</Link></li>
            <li><Link href="/sources">Sources</Link></li>
            <li><Link href="/about">About and content policy</Link></li>
            <li><a href="/rss.xml">RSS</a></li>
          </ul>
        </nav>
      </div>
      <p className="muted small footer-legal">
        No cookies. No trackers. No third-party scripts. &copy; {new Date().getUTCFullYear()} {SITE.name}
      </p>
    </footer>
  );
}
