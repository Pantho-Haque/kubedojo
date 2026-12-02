# Deploying KubeDojo

`npm run build` produces `dist/`: plain static files, one HTML file per route (`/`, `/blog`, `/blog/<slug>`, `/privacy`, `/app`) plus `404.html`.
No server code. Set `VITE_SITE_URL=https://your-domain` when building to get canonical URLs, `sitemap.xml` and `feed.xml`
(and `VITE_BASE=/sub/` if it is served from a sub-path).

The build also writes the security headers that matter, with the correct Content-Security-Policy hash for the one inline script:

| Host | What to use |
| --- | --- |
| Netlify, Cloudflare Pages | `dist/_headers` is picked up automatically. Unknown paths get `404.html`. |
| Vercel | copy `dist/_deploy/vercel.json` to the project root (clean URLs and the same headers). |
| nginx / Docker | `dist/_deploy/nginx.conf`, or just `docker build` with the Dockerfile in the project root. |
| GitHub Pages, S3 + CDN | upload `dist/`; add the headers in the CDN if it supports them. The site works without them. |

The policy sets `connect-src https://trackima.pantho-haque-dev.workers.dev`: after loading, the only requests the app can make are cookie-free [Trackima](https://trackima.vercel.app) analytics, and the browser enforces it.

For the complete step-by-step deployment guide (Cloudflare Worker, D1, Google OAuth, Vite, Vercel, and all `pnpm` scripts), see [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md).

## Auth & Progress Worker (`worker/`)

Optional Google Sign-In and cross-device progress sync run on a dedicated Cloudflare Worker with its own D1 database (`kubedojo`), mirroring Trackima's setup:

1. Create the D1 database once and paste its `database_id` into `worker/wrangler.jsonc`:
   ```sh
   pnpm run wrangler d1 create kubedojo
   ```
2. Set production secrets and public vars:
   - `worker/wrangler.jsonc` -> `vars.GOOGLE_CLIENT_ID` and `vars.PUBLIC_URL` (e.g. your Vercel site URL)
   - `openssl rand -base64 48 | pnpm run wrangler secret put SESSION_SECRET`
   - `pnpm run wrangler secret put GOOGLE_CLIENT_SECRET`
3. Local development:
   ```sh
   cp worker/.dev.vars.example worker/.dev.vars
   pnpm run worker:seed
   pnpm run worker:dev   # http://127.0.0.1:8787 (Vite proxies /api and /auth here)
   ```
4. Deploy Worker + D1 migrations + Vercel web app (checks Cloudflare & Vercel login via `scripts/login.mjs`):
   ```sh
   pnpm run deploy:worker
   pnpm run deploy:web
   # or both:
   pnpm run deploy
   ```
