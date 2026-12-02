#!/usr/bin/env node
// Runs before deploys: makes sure you're logged in, and asks you to log in if not.
//   node scripts/login.mjs cloudflare   -> wrangler (deploy:worker)
//   node scripts/login.mjs vercel       -> vercel, plus the project link in .vercel (deploy:web)
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const worker = join(root, 'worker');
const quiet = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
};
const ask = (title, cmd, args, cwd) => {
  console.log(`\n▶ ${title}`);
  if (spawnSync(cmd, args, { cwd, stdio: 'inherit' }).status !== 0) {
    console.error(`✗ ${title} didn't finish. Nothing was deployed.`);
    process.exit(1);
  }
};

const checks = {
  cloudflare() {
    const login = () => quiet('pnpm', ['exec', 'wrangler', 'whoami'], worker);
    const loggedIn = r => r.ok && !/not authenticated|not logged in/i.test(r.out);
    if (!loggedIn(login())) ask('Log in to Cloudflare (a browser window opens)', 'pnpm', ['exec', 'wrangler', 'login'], worker);
    if (!loggedIn(login())) { console.error('✗ Still not logged in to Cloudflare.'); process.exit(1); }
    console.log(`✓ Cloudflare: ${/associated with the email (\S+?)\.?\s/.exec(login().out)?.[1] ?? 'logged in'}`);
  },
  vercel() {
    const who = () => quiet('pnpm', ['exec', 'vercel', 'whoami'], root);
    if (!who().ok) ask('Log in to Vercel', 'pnpm', ['exec', 'vercel', 'login'], root);
    const user = who();
    if (!user.ok) { console.error('✗ Still not logged in to Vercel.'); process.exit(1); }
    console.log(`✓ Vercel: ${user.out.trim().split('\n').at(-1)}`);
    if (!existsSync(join(root, '.vercel/project.json'))) {
      ask('Link this repo to your Vercel project (choose the existing "kubedojo" project; don\'t create a new one if one exists)', 'pnpm', ['exec', 'vercel', 'link'], root);
    }
  },
};

const target = process.argv[2];
if (!checks[target]) { console.error('usage: node scripts/login.mjs cloudflare|vercel'); process.exit(2); }
checks[target]();
