import { getNonce } from '@/lib/nonce';

/** JSON-LD data block. `<` is escaped so content can never close the script element. */
export default async function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const nonce = await getNonce();
  const json = JSON.stringify(data).replace(/</g, '\u003c').replace(/>/g, '\u003e').replace(/&/g, '\u0026');
  return <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: json }} />;
}
