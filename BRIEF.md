# AR-15 Codex — build brief (shared contract for all builders)

Date: 2026-12-02.
Purpose: a purely EDUCATIONAL site that teaches the AR-15 end to end: history, mechanics, and its future.
Working name: **The AR-15 Codex** (slug `ar15-codex`). Repo: `~/ar15-site`. Next.js 14 App Router, TypeScript.

## Experience
- Long-form scroll story in chapters. A sticky 3D rifle (Blender-made GLB, rendered with three.js / react-three-fiber) reacts to scroll: rotates, explodes into parts, highlights the part being taught, reassembles.
- Very infographic: timeline, parts map, cycle-of-operations wheel (8 steps), gas-system flow diagram, caliber/spec cards, law timeline, "by the numbers" stats. SVG/CSS, animated on scroll. Reduced-motion = still frames.
- Copy goal: make the reader consume the whole thing. Each chapter opens with a hook, closes with an open loop teasing the next. Chapter progress rail. Plain, vivid, confident. Short sentences. No hype words, no em dashes, no exclamation marks.
- Blog at /blog (markdown in content/blog), essential for SEO: index, post pages, tags, reading time, RSS, sitemap, JSON-LD Article.

## Chapters (ids are fixed)
1. `origins` — Stoner, ArmaLite, AR-10 to AR-15, "AR" = ArmaLite Rifle.
2. `adoption` — Colt, Vietnam, M16/M16A1 lessons, civilian SP1, M16A2, M4.
3. `anatomy` — the parts: lower, upper, barrel, handguard, BCG, charging handle, buffer system, fire control group (semi-auto only), stock, grip, magazine, muzzle device, optics rail.
4. `cycle` — the 8-step cycle of operations: firing, unlocking, extracting, ejecting, cocking, feeding, chambering, locking.
5. `gas` — direct impingement (Stoner's expanding-gas internal piston) vs short-stroke piston.
6. `modularity` — why it is the "Lego" rifle; calibers (5.56 NATO / .223 Rem and others), barrel lengths, twist rates.
7. `law` — 2A, NFA 1934, 1994 ban and 2004 sunset, Heller, McDonald, Bruen, current state landscape (general, "laws vary, check yours"). Neutral, factual, sourced.
8. `safety` — the four rules, storage, training.
9. `future` — materials, suppressors and hearing, optics/electronics, new cartridges, legal fights ahead.

## Content boundaries (hard)
- Encyclopedic level only (what a museum, gun magazine, or Wikipedia covers).
- NEVER: full-auto conversion, auto sears/lightning links, bump-fire or forced-reset how-to, drilling/milling/finishing 80% lowers, homemade suppressors, any step-by-step manufacturing or modification instructions, ways around any law.
- Fire control group is described as semi-automatic only.
- Every factual claim in content must be verifiable; sources listed per chapter/post. No invented stats.

## Visual rules (anti-slop)
- No cream + orange, no gradient text, no italic-serif accent words, no fake dashboards, no floating blobs.
- Palette: gunmetal/near-black (#0d0f10, #16191b), steel grey (#8a9399), bone white (#e9e6df) for text, ONE accent: FDE / flat dark earth (#b89a6a). Diagram lines in steel and accent only.
- Type: display = a condensed industrial face (e.g. "Big Shoulders Display" or "Oswald" via next/font/google, self-hosted by next/font); body = "IBM Plex Sans"; mono for specs = "IBM Plex Mono".
- One key light upper-left in the 3D scene; the rifle sits on a surface with a contact shadow.

## 3D contract (Blender -> GLB)
File: `public/models/ar15.glb` (Draco OFF, keep < 3 MB). Rifle points +X (muzzle at +X), Y up, origin near the magazine well, overall length ~0.9 units (metres scale, ~35 in).
Each part is a separate top-level object with EXACT names:
`lower_receiver, upper_receiver, barrel, gas_block, gas_tube, handguard, muzzle_device, bolt_carrier, bolt, charging_handle, buffer_tube, buffer, action_spring, stock, pistol_grip, trigger_group, magazine, rail_optic`
Materials: `anodized` (matte black aluminium), `parkerized` (dark grey steel), `polymer` (black), `fde` (#b89a6a polymer) used on stock + grip + magazine. Also render stills to `public/renders/` (hero.png 2400x1350, exploded.png, bcg.png) on a dark backdrop.
Site explodes parts by offsetting these named nodes along their own vectors; the site owns the explode offsets.

## Content contract
- Chapters: `content/chapters/<id>.json` = { id, number, title, kicker, hook, body: [paragraph strings], facts: [{label, value, source}], callouts?: [..], openLoop, sources: [{title, url}] }.
- Blog: `content/blog/<slug>.md` with frontmatter: title, description, date (YYYY-MM-DD), tags [..], readingTime? , cover? ; body in plain Markdown (no raw HTML).

## Security (major)
- No server forms, no API routes, no database, no third-party scripts, no external fonts at runtime, no cookies, no analytics trackers.
- Middleware nonce-based CSP with 'strict-dynamic'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'.
- HSTS (2y, includeSubDomains, preload), X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy denying camera/mic/geo/payment/usb etc., COOP same-origin, CORP same-origin, X-Frame-Options DENY, poweredByHeader false.
- /.well-known/security.txt, robots.txt, sitemap.xml.
- `npm audit` clean (no high/critical), pinned lockfile.
- Vercel firewall rules applied at deploy time (by the integrator).

## Update 2026-12-02
- Brand: **The People's Rifle** (target domain thepeoplesrifle.com). Tagline: "America's most popular rifle, explained."
- New advocacy section `/bill-watch` from content/billwatch.json: current AR-15 ban bills, sponsors by public record (name, office, party, state, official bill link), what each does, sourced case against. Clearly labelled advocacy, kept apart from the neutral education chapters. No insults, no personal info, no contact/harass calls to action.
