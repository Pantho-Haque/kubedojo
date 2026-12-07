# KubeDojo Deployment Guide

KubeDojo splits into two parts that work together behind one public domain:

1. **Web app (Vite + React + prerendered static site)** — built with `vite build`, `vite build --ssr`, and [`scripts/prerender.mjs`](../scripts/prerender.mjs) into `dist/`, then hosted on Vercel (or any static host).
2. **Auth & Progress API (Cloudflare Worker + D1)** — a dedicated Hono worker in [`worker/`](../worker) backed by a separate D1 SQLite database (`kubedojo`) for Google Sign-In (`users`), synced progress (`user_progress`), and `audit_log`.

In production, [`vercel.json`](../vercel.json) rewrites `/api/*` and `/auth/*` on the same origin to the Cloudflare Worker so `__Host-session` and `__Host-oauth` cookies work without cross-site cookie issues.

```
Browser
  │
  ├── / , /academy , /blog , /go , /app ──▶ Vercel static files (dist/)
  └── /api/* , /auth/* ──────────────────▶ Vercel rewrite ──▶ Cloudflare Worker (kubedojo) ──▶ D1 (kubedojo)
```

---

## 1. Prerequisites

- **Node.js** `>= 22` and **pnpm** `10` (declared in [`package.json`](../package.json))
- A **Cloudflare** account (free tier supports Workers + D1)
- A **Vercel** account (for hosting the static Vite build + `/api` & `/auth` rewrites)
- A **Google Cloud** OAuth 2.0 Web Client (for Google Sign-In / One Tap)

Install workspace dependencies (both root and `worker/`):

```sh
pnpm install
```

If `workerd` or `esbuild` build scripts were not run yet, run:

```sh
pnpm rebuild
```

---

## 2. Local Development (Vite + Worker)

### Configure local Worker secrets

Copy [`worker/.dev.vars.example`](../worker/.dev.vars.example) to `worker/.dev.vars` (gitignored):

```sh
cp worker/.dev.vars.example worker/.dev.vars
```

Default values in `worker/.dev.vars`:

- `DEV_LOGIN=true` — enables `GET /auth/dev?email=you@example.com` on `localhost` / `127.0.0.1` without Google credentials.
- `SESSION_SECRET=...` — any 32+ character string for local cookie signing.
- `PUBLIC_URL=http://localhost:5173` — the site you open locally. Vite proxies `/api` and `/auth` to the Worker, so the Worker sees another host; this tells it which origin to trust (same-site check on `/api/sync`, `/api/me`) and where Google sends you back. Over plain http the session cookie is `session` (no `__Host-`, no `Secure`), because Safari drops Secure cookies on `http://localhost`.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — optional locally; fill in if testing real Google OAuth on `http://localhost:5173`.

### Initialize the local D1 database

```sh
pnpm run worker:seed
```

This applies every file in [`worker/migrations/`](../worker/migrations/) (`0001_init.sql`, `0002_profile.sql`) to the local `.wrangler/` D1 state and inserts a `dev@localhost` user (`u_dev`). Then open `http://localhost:5173/profile` and press **Dev sign-in (no Google)**.

### Run both servers

Start the Cloudflare Worker and Vite dev server in two terminals:

```sh
# Terminal 1 — Worker on http://127.0.0.1:8787
pnpm run worker:dev

# Terminal 2 — Data build + Vite dev server on http://localhost:5173
pnpm run dev
```

[`vite.config.js`](../vite.config.js) proxies `/api/*` and `/auth/*` to `http://127.0.0.1:8787`, so both frontend and auth run on the same origin (`http://localhost:5173`).

---

## 3. Pre-Deploy Verification

Run the full check suite before deploying:

```sh
pnpm run check
```

`pnpm run check` runs, in order:
1. `eslint .` (`pnpm run lint`)
2. `tsc -p src/go && pnpm -C worker typecheck` (`pnpm run typecheck`)
3. `prepare:data`, headless simulator & Go tests, plus `vitest run` against Miniflare + D1 in `worker/` (`pnpm run test`)
4. `prepare:data`, `vite build`, `vite build --ssr`, and `scripts/prerender.mjs` (`pnpm run build`)

Additional focused commands:

```sh
pnpm run worker:types       # Regenerate worker/worker-configuration.d.ts via wrangler types
pnpm run worker:typecheck   # Typecheck worker TypeScript only
pnpm run worker:test        # Run Worker Vitest suite (Miniflare + D1 migrations)
pnpm run preview            # Serve dist/ locally on http://localhost:4173 with _headers
```

---

## 4. One-Time Production Setup

Do this once before your first remote deployment.

### A. Create the D1 database

```sh
pnpm run wrangler d1 create kubedojo
```

Copy the returned `database_id` into [`worker/wrangler.jsonc`](../worker/wrangler.jsonc):

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "kubedojo",
    "database_id": "<your-database-id>",
    "migrations_dir": "migrations"
  }
]
```

### B. Configure Google OAuth

In **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs (Web application)**:

- **Authorized JavaScript origins:**
  - `https://<your-production-domain>` (e.g. `https://kubedojo.vercel.app`)
  - `http://localhost:5173` (optional, for local testing)
- **Authorized redirect URIs:**
  - `https://<your-production-domain>/auth/google/callback`
  - `http://localhost:5173/auth/google/callback` (optional, for local testing)

Set the public Client ID and public site URL in [`worker/wrangler.jsonc`](../worker/wrangler.jsonc):

```jsonc
"vars": {
  "DEV_LOGIN": "false",
  "GOOGLE_CLIENT_ID": "<your-google-client-id>.apps.googleusercontent.com",
  "PUBLIC_URL": "https://<your-production-domain>"
}
```

### C. Push Worker secrets to Cloudflare

Never commit secrets to `wrangler.jsonc`. Store them with `wrangler secret put`:

```sh
openssl rand -base64 48 | pnpm run wrangler secret put SESSION_SECRET
pnpm run wrangler secret put GOOGLE_CLIENT_SECRET
```

### D. Match the Worker URL in `vercel.json`

Check the `workers.dev` URL printed when deploying the Worker (default: `https://kubedojo.<your-subdomain>.workers.dev`) and make sure [`vercel.json`](../vercel.json) points `/api/:path*` and `/auth/:path*` to it:

```json
"rewrites": [
  {
    "source": "/api/:path*",
    "destination": "https://kubedojo.<your-subdomain>.workers.dev/api/:path*"
  },
  {
    "source": "/auth/:path*",
    "destination": "https://kubedojo.<your-subdomain>.workers.dev/auth/:path*"
  }
]
```

---

## 5. Deploying with `pnpm` Scripts

All deployment scripts use [`scripts/login.mjs`](../scripts/login.mjs) to verify CLI authentication (and Vercel project linking) before running anything remote.

### Deploy everything (Worker + D1 + Web)

```sh
pnpm run deploy
```

This runs `pnpm run deploy:worker` followed by `pnpm run deploy:web`.

### Deploy only the Cloudflare Worker + D1 migrations

```sh
pnpm run deploy:worker
```

Step-by-step, this runs:
1. `node scripts/login.mjs cloudflare` — checks `wrangler whoami` in `worker/` and launches `wrangler login` if unauthenticated.
2. `pnpm -C worker exec wrangler d1 migrations apply kubedojo --remote` — applies any pending SQL files in `worker/migrations/` to the remote D1 database.
3. `pnpm -C worker exec wrangler deploy` — deploys [`worker/src/index.ts`](../worker/src/index.ts) to Cloudflare Workers.

### Deploy only the Vite web app (Vercel)

```sh
pnpm run deploy:web
```

Step-by-step, this runs:
1. `node scripts/login.mjs vercel` — checks `vercel whoami` and verifies `.vercel/project.json` exists (running `vercel login` / `vercel link` if missing).
2. `pnpm run build` — runs:
   - `npm run prepare:data` (`build-engine.mjs`, `build-blog.mjs`, `build-academy.mjs`, `build-go.mjs`, `build-demo.mjs`)
   - `vite build` → client bundle in `dist/`
   - `vite build --ssr src/entry-server.jsx --outDir dist-ssr` → SSR bundle for prerendering
   - `node scripts/prerender.mjs` → prerenders HTML routes, `404.html`, `robots.txt`, `_headers`, `_redirects`, and `_deploy/{nginx.conf,vercel.json}`
3. `pnpm exec vercel build --prod` — builds the prebuilt Vercel output using [`vercel.json`](../vercel.json).
4. `pnpm exec vercel deploy --prebuilt --prod` — uploads and promotes the production deployment.

> **Tip (SEO / canonical URLs):** Pass `VITE_SITE_URL` when building so `prerender.mjs` generates canonical `<link>` tags, `sitemap.xml`, and `feed.xml`:
> ```sh
> VITE_SITE_URL=https://<your-production-domain> pnpm run deploy:web
> ```

---

## 6. Alternative Builds & Static/Docker Hosting

If you are deploying the Vite frontend without Vercel:

| Target | Command / Output | Notes |
| :--- | :--- | :--- |
| **Offline single HTML file** | `pnpm run build:single` | Outputs `dist-single/index.html` using `HashRouter` (`SINGLE_FILE=1 VITE_ROUTER=hash`). Intended for `file://` without backend auth. |
| **Sub-path hosting** | `VITE_BASE=/sub/ pnpm run build` | Sets Vite's `base` path. |
| **Docker + nginx** | `docker build -t kubedojo .` | Uses [`Dockerfile`](../Dockerfile) and `dist/_deploy/nginx.conf`. Add `/api` and `/auth` `proxy_pass` blocks if wiring the Worker through nginx. |
| **Netlify / Cloudflare Pages** | `pnpm run build` → upload `dist/` | `dist/_headers` and `dist/_redirects` are picked up automatically. |

---

## 7. `pnpm` Script Reference

| Script | Scope | Purpose |
| :--- | :--- | :--- |
| `pnpm run dev` | Root | Build content/engine and start Vite dev server (`:5173`) with `/api` & `/auth` proxy |
| `pnpm run worker:dev` | Worker | Start local Wrangler dev server (`:8787`) |
| `pnpm run worker:seed` | Worker | Apply local D1 migrations and seed `dev@localhost` |
| `pnpm run worker:types` | Worker | Regenerate `worker/worker-configuration.d.ts` from `wrangler.jsonc` |
| `pnpm run worker:typecheck` | Worker | Typecheck `worker/src` and `worker/test` |
| `pnpm run worker:test` | Worker | Run Vitest suite with `@cloudflare/vitest-plugin` (Miniflare + D1) |
| `pnpm run wrangler -- <args>` | Worker | Run any Wrangler command inside `worker/` (e.g. `d1 execute`, `secret put`, `tail`) |
| `pnpm run build` | Root | Full Vite client + SSR build + prerender into `dist/` |
| `pnpm run build:single` | Root | Build standalone offline bundle into `dist-single/` |
| `pnpm run preview` | Root | Serve `dist/` locally on `:4173` with `_headers` and `_redirects` |
| `pnpm run check` | Both | Run lint, typecheck (Go + Worker), all tests, and production build |
| `pnpm run deploy:worker` | Worker | Login check → remote D1 migrations → `wrangler deploy` |
| `pnpm run deploy:web` | Root | Login check → `pnpm run build` → Vercel prebuilt prod deploy |
| `pnpm run deploy` | Both | Deploy Worker + D1 first, then deploy Web to Vercel |

---

## 8. Accounts and progress sync (how it works)

Signing in is optional. Without it, progress stays in the browser's local storage exactly as before, and the page makes **no** requests to the Worker.

- **Sign-in:** `/profile` → *Continue with Google* (`/auth/google?next=/profile`). The Worker sets `__Host-session` (httpOnly, 30 days) and `kd_in=1` (readable, same lifetime). `kd_in` only tells the page "this browser is signed in, so sync".
- **On page load (signed in):** one `POST /api/sync` sends this browser's copy of every scope and gets back the merged copy plus the profile. The merged copy is written to local storage, so anything done before signing in, or on another device, ends up in both places.
- **While you use the site:** changes go to local storage only.
- **When the tab is hidden or closed, and every 15 minutes:** one `POST /api/sync` (fetch `keepalive`) with only the scopes that changed since the last send. Nothing changed → no request.
- **Merging is done by the Worker** ([`worker/src/merge.ts`](../worker/src/merge.ts)): progress only grows (union of finished lessons and ticks, larger counters, newer `last`, latest quiz answer), so two browsers never overwrite each other. Resets made while signed in are recorded (`resets` in the academy scope) so the account and other browsers drop the same lessons. The Worker writes a row only when the merged copy differs.
- **What is synced** ([`src/account/sync.js`](../src/account/sync.js)): `academy` = `kd.academy.v1` + the AI/ML courses' `ls:<course>`; `blog` = `kubedojo:read`, `kubedojo:last`; `go` = `gothik-name`, `gothik-stats-v1`. Playground worlds and UI settings stay in the browser.
- **Profile** (`/profile`): name (editable display name; email and picture come from Google), member since, last sign-in, sync status and *Sync now*, progress per course with reset, guides read, *Download your data*, *Sign out* (optionally clearing this browser), *Delete account* (type your email; removes the user row and its progress).
- **Endpoints:** `POST /api/sync`, `GET /api/progress`, `DELETE /api/progress/:scope`, `GET|PATCH|DELETE /api/me`, `POST /auth/logout`.

Free-plan budget: roughly 3–4 requests and a few row writes per signed-in visit, so about 4,000 daily active signed-in learners fit in Workers Free (100k requests/day) and D1 Free (100k rows written/day). The tightest limit is D1's 500 MB per database on the free plan, about 17,000 accounts at ~30 KB each.

## 9. Post-Deploy Verification & Troubleshooting

1. **Check the Worker directly:**
   ```sh
   curl https://kubedojo.<your-subdomain>.workers.dev/api/health
   # {"ok":true}
   ```
2. **Check the rewrite through your Vercel domain:**
   ```sh
   curl https://<your-production-domain>/api/config
   # {"googleClientId":"...","devLogin":false}
   ```
3. **Sign in for real:** open `https://<your-production-domain>/profile`, press *Continue with Google*, and check that you come back signed in with your name and picture. Tick a task in any lesson, switch tabs, then:
   ```sh
   pnpm run wrangler -- d1 execute kubedojo --remote --command "SELECT user_id, scope, length(data), updated_at FROM user_progress;"
   ```
4. **Inspect remote D1 tables:**
   ```sh
   pnpm run wrangler -- d1 execute kubedojo --remote --command "SELECT count(*) AS users FROM users;"
   ```
4. **Common issues:**
   - **OAuth `redirect_uri_mismatch`:** Verify `vars.PUBLIC_URL` in [`worker/wrangler.jsonc`](../worker/wrangler.jsonc) matches the exact browser origin (no trailing slash) and `<PUBLIC_URL>/auth/google/callback` is registered in Google Cloud Console.
   - **Session cookie not saved:** `__Host-session` requires HTTPS (or `http://localhost` in modern browsers) and must be accessed through the same origin as the page (via the [`vercel.json`](../vercel.json) rewrites or Vite dev proxy).
   - **500 on `/auth/google` or `/api/me`:** Ensure `SESSION_SECRET` (32+ characters) and `GOOGLE_CLIENT_SECRET` were uploaded via `pnpm run wrangler secret put ...`.
