import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page narrow notfound">
      <p className="eyebrow mono">404</p>
      <h1>Nothing in the chamber</h1>
      <p className="lede">That page does not exist or has moved.</p>
      <p>
        <Link className="btn" href="/">Back to the story</Link> <Link className="btn-ghost" href="/blog">Read the blog</Link>
      </p>
    </div>
  );
}
