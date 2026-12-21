// Replays the PostgreSQL course's lab sessions in the simulator and in a real PostgreSQL server (docker, postgres:latest = 19.x)
// and prints every difference. Run after changing content/academy/postgres/pg*.js:
//   node scripts/postgres-vs-real.mjs          (needs docker; starts and removes its own container "pgsim-vs")
//   node scripts/postgres-vs-real.mjs heap     (one case)
// Exits 1 on an unexpected difference.
//
// What is normalised (it can never match byte for byte), applied to BOTH sides:
//   - "Time: 0.123 ms" after \timing; EXPLAIN costs, actual times, Planning/Execution Time, Memory/Buckets lines and Buffers lines,
//     and the QUERY PLAN header/separator width (it depends on the longest line);
//   - process ids (the simulator session takes the real session's pid, then it becomes PID<name>);
//   - WAL positions (LSNs) and timestamps;
//   - the xid counter: the simulator starts at the real server's next xid, read after the case database is created.
// The real server runs with autovacuum_naptime=1h (autovacuum never fires during a case), max_parallel_workers_per_gather=0 and
// shared_preload_libraries=pg_stat_statements, which is how the lab server is described in the lessons.
// KNOWN lists deliberate differences, with the reason.
import vm from 'node:vm'; import { readFileSync, existsSync } from 'node:fs'; import { execSync, spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
const dir = fileURLToPath(new URL('../content/academy/postgres/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files.filter(f => /^pg[a-z]+\.js$/.test(f));
const NAME = 'pgsim-vs';
const sh = c => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// cases: name -> list of steps. A step is a string (session "a") or { s: 'b', sql, blocks?: true, sleep?: ms }.
// The string '@sleep 1300' waits (statistics are flushed about once a second).
import { CASES } from './postgres-cases.mjs';

// Lines the real server prints differently for a known, explained reason: "case: line" -> reason.
const KNOWN = new Map([
  ['autovac: SHOW autovacuum_naptime;', 'the real server in this harness uses a 1 h naptime so autovacuum never fires'],
]);

class Real {
  constructor(db) { this.p = spawn('docker', ['exec', '-i', NAME, 'sh', '-c', `psql -U postgres -X -d ${db} 2>&1`]); this.buf = ''; this.n = 0; this.p.stdout.on('data', d => { this.buf += d; }); }
  async send(sql, wait = 8000) {
    const id = ++this.n;
    this.p.stdin.write(sql + '\n\\echo @@E' + id + '@@\n');
    return this.take(id, wait);
  }
  async take(id, wait) { const mark = '@@E' + id + '@@\n'; const t0 = Date.now(); while (Date.now() - t0 < wait) { const i = this.buf.indexOf(mark); if (i >= 0) { const out = this.buf.slice(0, i); this.buf = this.buf.slice(i + mark.length); return out; } await sleep(15); } return null; }
  async pid() { return Number((await this.send('select pg_backend_pid();')).split('\n')[2]); }
  close() { this.p.stdin.end(); this.p.kill(); }
}

function normalise(text, pids) {
  let t = text.replace(/\r/g, '');
  t = t.replace(/Time: [\d.]+ ms/g, 'Time: <t> ms');
  if (/QUERY PLAN/.test(t)) {
    t = t.replace(/^\(\d+ rows?\)$/gm, '');
    t = t.split('\n').filter(l => !/^\s*Buffers: /.test(l) && !/^Planning:$/.test(l.trim()) ).join('\n');
    t = t.replace(/cost=\d+\.\d+\.\.\d+\.\d+/g, 'cost=<c>').replace(/actual time=[\d.]+\.\.[\d.]+/g, 'actual time=<t>').replace(/(Planning|Execution) Time: [\d.]+ ms/g, '$1 Time: <t> ms').replace(/Memory( Usage)?: \d+kB/g, 'Memory$1: <m>kB').replace(/Buckets: \d+/g, 'Buckets: <b>').replace(/Disk: \d+kB/g, 'Disk: <m>kB');
    t = t.split('\n').map(l => l.replace(/\s+$/, '')).filter(l => !/^-+$/.test(l.trim()) || false).filter(l => !/^\s*QUERY PLAN\s*$/.test(l) && !/^[-+]+$/.test(l.trim())).join('\n');
  }
  t = t.replace(/\b1[67]\d\d\d\b/g, '<oid>').replace(/\b[0-9A-F]{1,8}\/[0-9A-F]{6,8}\b/g, '<lsn>').replace(/\b20\d\d-\d\d-\d\d \d\d:\d\d:\d\d(\.\d+)?[+-]\d\d\b/g, '<ts>');
  for (const [pid, name] of Object.entries(pids)) t = t.replace(new RegExp('\\b' + pid + '\\b', 'g'), 'PID' + name);
  return t.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();
}

// The course itself: every terminal lab (setup + each goal's solve lines) and the isolation scenarios are replayed too.
const ALL = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
let LABS = {};
try {
  const have = ALL.filter(f => existsSync(dir + f)); // while the course is being written, some module files do not exist yet
  const shim = have.includes('course.js') ? '' : '\nconst COURSE = { modules: [typeof PQ1 !== "undefined" && PQ1, typeof PQ2 !== "undefined" && PQ2, typeof PQ3 !== "undefined" && PQ3, typeof PQ4 !== "undefined" && PQ4].filter(Boolean) };';
  const C2 = vm.runInNewContext(have.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + shim + '\n;({ out: Object.assign({}, PQL_replay(), typeof PQ1_replay === "function" ? PQ1_replay() : {}) })', {});
  LABS = C2.out;
} catch (e) { console.log('course labs not replayed yet: ' + e.message); }
Object.assign(CASES, LABS);
const CTX = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ PQS_new, PQS_connect, PQS_run, PQS_pump })', {});
async function main() {
  const only = process.argv[2];
  try { sh(`docker rm -f ${NAME}`); } catch {}
  sh(`docker run -d --name ${NAME} -e POSTGRES_PASSWORD=pw postgres:latest -c autovacuum_naptime=3600 -c max_parallel_workers_per_gather=0 -c shared_preload_libraries=pg_stat_statements`);
  for (let i = 0; i < 60; i++) { try { sh(`docker exec ${NAME} psql -U postgres -X -tAc "select 1"`); break; } catch { await sleep(500); } }
  await sleep(1500);
  let diffs = 0, total = 0, known = 0;
  try {
    for (const [name, steps] of Object.entries(CASES)) {
      if (only && name !== only && !(only.endsWith('*') && name.startsWith(only.slice(0, -1)))) continue;
      const db = 'c_' + name.replace(/\W/g, '_');
      sh(`docker exec ${NAME} psql -U postgres -X -q -c "create database ${db}"`);
      const base = Number(sh(`docker exec ${NAME} psql -U postgres -X -d ${db} -tAc "select txid_current()"`).trim());
      const s = CTX.PQS_new({ xid: base + 1, db, auto: 'wait' });
      const real = {}, sim = { a: 1 }, pids = {};
      const sessReal = async nm => { if (!real[nm]) { real[nm] = new Real(db); } return real[nm]; };
      const sessSim = nm => { if (!sim[nm]) sim[nm] = CTX.PQS_connect(s, { auto: 'wait' }).id; return sim[nm]; };
      const pending = [];
      for (const st of steps) {
        if (typeof st === 'string' && st.startsWith('@sleep')) { await sleep(Number(st.split(' ')[1])); continue; }
        const step = typeof st === 'string' ? { s: 'a', sql: st } : st; const nm = step.s || 'a';
        const R = await sessReal(nm); sessSim(nm);
        if (!pids[nm]) { const rp = await R.pid(); pids[rp] = nm; s.sess[sim[nm]].pid = Number(rp); /* same pid as the real session, so column widths agree */ }
        if (step.sleep) await sleep(step.sleep);
        // real
        let realOut; const myId = R.n + 1;
        realOut = await R.send(step.sql, step.blocks ? 900 : 8000);
        let realBlocked = false; if (realOut === null) { realBlocked = true; pending.push({ nm, id: myId, R }); realOut = '(blocked)'; }
        // sim
        const r = CTX.PQS_run(s, step.sql, sim[nm]); let simOut = r.blocked ? '(blocked)' : r.out;
        total++;
        // outputs that arrived for blocked sessions after this step
        await sleep(realBlocked ? 0 : 250);
        for (const p of pending.slice()) { const o = await p.R.take(p.id, 600); if (o !== null) { pending.splice(pending.indexOf(p), 1); realOut = realOut.replace(/\n+$/, '') + `\n[${p.nm} resumed]\n` + o; } }
        const simLate = []; for (const k of Object.keys(sim)) { const q = s.sess[sim[k]]; if (q.inbox.length && !(k === nm && false)) { simLate.push(`[${k} resumed]\n` + q.inbox.join('\n')); q.inbox = []; } }
        if (simLate.length) simOut += '\n' + simLate.join('\n');
        const a = normalise(simOut, pids), b = normalise(realOut, pids);
        if (a !== b) {
          const key = name + ': ' + step.sql;
          if (KNOWN.has(key)) { known++; continue; }
          diffs++; console.log(`--- ${name}: ${step.sql}\nSIM:\n${a}\nREAL:\n${b}\n`); if (process.env.DEBUG) console.log(JSON.stringify(a), JSON.stringify(b));
        }
      }
      for (const R of Object.values(real)) R.close();
    }
  } finally { try { sh(`docker rm -f ${NAME}`); } catch {} }
  console.log(`${total} statements compared, ${known} known, ${diffs} unexpected difference(s)`); process.exit(diffs ? 1 : 0);
}
main();
