# The People's Rifle

**America's most popular rifle, explained.** This is an open-source educational site about the AR-15: its history, how every part works, the law around it, and where it is going. A scroll-driven 3D model, built in Blender, comes apart as you read.

Live: https://thepeoplesrifle.vercel.app

## What's inside
- `/`: the scroll story in 9 chapters, with a sticky 3D rifle (three.js / react-three-fiber) that rotates, explodes and highlights parts
- `/blog`: sourced articles, with RSS, a sitemap and JSON-LD
- `/bill-watch`: our advocacy page, with current AR-15 ban bills, sponsors by public record, and a sourced case against them
- `/sources`: every source cited on the site

## Content policy
Encyclopedic level only. The site will never publish manufacturing, conversion or modification instructions: no full-auto conversion, auto sears, bump-fire or forced-reset how-to, 80% lower finishing, or homemade suppressors. Pull requests that add any of these will be closed. Every factual claim needs a source.

## Run it
```bash
npm ci
npm run dev        # http://localhost:3000
npm run build && npm start
```
Optional env: `SITE_URL` (canonical URL), `SECURITY_CONTACT` (security.txt contact).

## Rebuild the 3D model
Blender 4.x or 5.x, headless:
```bash
blender --background --factory-startup --python blender/build_ar15.py
```
This writes `public/models/ar15.glb` and `public/renders/*.png`. Add `-- --no-render` to export the model only. On Windows, `blender/run.ps1` wraps this and accepts a `BLENDER` env var for the executable path.

## Stack
Next.js 15 (App Router), React 19, three.js, @react-three/fiber and drei, and a unified/remark/rehype-sanitize markdown pipeline (raw HTML is stripped).

## Contributing
Corrections with sources are the most valuable contribution. For content edits, cite a primary or authoritative source (court opinions, congress.gov, state legislature sites, museum or military records). Keep copy plain: short sentences, no exclamation marks, no em dashes.

## License
The code is MIT (`LICENSE`). The content, model and renders are CC BY 4.0 (`LICENSE-CONTENT.md`).

## Deploys
Every push to `main` deploys to production on Vercel. Pull requests get preview deployments.
