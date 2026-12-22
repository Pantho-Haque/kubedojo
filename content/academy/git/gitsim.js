// A small Git that stores real objects: SHA-1 over Git's own blob/tree/commit formats, so hashes match git 2.56
// for the same content, author and date. Output wording copied from git 2.56 (December 2026). Every top-level name starts with GS_.
// Simplifications: flat trees (no folders), mode 100644 only, one remote called origin, one fixed author and clock.
const GS_DATE = 1765000000, GS_DATESTR = 'Sat Dec 6 05:46:40 2025 +0000', GS_WHO = 'You <you@example.com>';
const GS_URL = 'github.com:acme/shop.git', GS_PATH = '/Users/you/shop';
const GS_url = g => (g.remote && g.remote.url) || GS_URL; // the lab's one remote is called origin; git remote add can give it another address

/* ---------- hashing ---------- */
function GS_utf8(str) { const s = unescape(encodeURIComponent(str)), b = new Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function GS_sha1(bytes) {
  const msg = bytes.slice(), bits = bytes.length * 8; msg.push(0x80); while (msg.length % 64 !== 56) msg.push(0);
  const hi = Math.floor(bits / 0x100000000), lo = bits >>> 0;
  msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0; const w = new Array(80);
  for (let off = 0; off < msg.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (msg[off + 4 * i] << 24) | (msg[off + 4 * i + 1] << 16) | (msg[off + 4 * i + 2] << 8) | msg[off + 4 * i + 3];
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
      const k = i < 20 ? 0x5A827999 : i < 40 ? 0x6ED9EBA1 : i < 60 ? 0x8F1BBCDC : 0xCA62C1D6;
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0; e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
  }
  return [h0, h1, h2, h3, h4].map(h => (h >>> 0).toString(16).padStart(8, '0')).join('');
}
const GS_hashRaw = (type, body) => GS_sha1(GS_utf8(type + ' ' + body.length + '\0').concat(body));
const GS_blobSha = text => GS_hashRaw('blob', GS_utf8(text));
const GS_hexBytes = h => { const b = []; for (let i = 0; i < 40; i += 2) b.push(parseInt(h.slice(i, i + 2), 16)); return b; };
const GS_treeBytes = map => Object.keys(map).sort().reduce((acc, n) => acc.concat(GS_utf8('100644 ' + n + '\0'), GS_hexBytes(map[n])), []);
const GS_commitText = (tree, parents, msg, bare) => 'tree ' + tree + '\n' + parents.map(p => 'parent ' + p + '\n').join('') + 'author ' + GS_WHO + ' ' + GS_DATE + ' +0000\ncommitter ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + msg + (bare ? '' : '\n');

/* ---------- the repository ---------- */
function GS_new() { return { objs: {}, seq: 0, refs: {}, head: 'main', detached: null, index: {}, conflicts: {}, work: {}, reflog: [], op: null, stash: [], upstream: {}, config: {}, remote: null, known: {}, bisect: null, orig: null, blog: {} }; }
const GS_putBlob = (g, text) => { const h = GS_blobSha(text); if (!g.objs[h]) g.objs[h] = { type: 'blob', text }; return h; };
const GS_putTree = (g, map) => { const h = GS_hashRaw('tree', GS_treeBytes(map)); if (!g.objs[h]) g.objs[h] = { type: 'tree', map: Object.assign({}, map) }; return h; };
function GS_putCommit(g, map, parents, msg, local = true, bare = false) {
  const tree = GS_putTree(g, map), text = GS_commitText(tree, parents, msg, bare), bytes = GS_utf8(text), h = GS_hashRaw('commit', bytes);
  if (!g.objs[h]) g.objs[h] = { type: 'commit', tree, parents: parents.slice(), msg, bare, seq: ++g.seq, size: bytes.length };
  if (local) g.known[h] = true;
  return h;
}
const GS_head = g => g.detached || g.refs['refs/heads/' + g.head] || null;
const GS_tree = (g, c) => c ? g.objs[g.objs[c].tree].map : {};
const GS_text = (g, h) => h === undefined ? undefined : g.objs[h].text;
const GS_short = h => h.slice(0, 7);
const GS_subj = (g, c) => g.objs[c].msg.split('\n')[0];
const GS_setHead = (g, sha) => { if (g.detached) g.detached = sha; else g.refs['refs/heads/' + g.head] = sha; };
// HEAD's reflog gets every move; a branch's own reflog (git reflog show <branch>) only the moves of that branch: not checkouts, and a rebase writes one summary line when it finishes.
const GS_blog = (g, br, sha, msg) => { g.blog = g.blog || {}; (g.blog[br] = g.blog[br] || []).unshift({ sha, msg }); };
const GS_log = (g, sha, msg, bmsg) => { g.reflog.unshift({ sha, msg }); const m = bmsg !== undefined ? bmsg : /^(checkout|rebase)/.test(msg) ? null : msg; if (m != null && !g.detached) GS_blog(g, g.head, sha, m); };
function GS_anc(g, c) { const seen = new Set(), st = c ? [c] : []; while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); for (const p of g.objs[x].parents) st.push(p); } return seen; }
const GS_isAnc = (g, a, b) => !!a && GS_anc(g, b).has(a);
function GS_base(g, a, b) { const A = GS_anc(g, a); let best = null; for (const x of GS_anc(g, b)) if (A.has(x) && (!best || g.objs[x].seq > g.objs[best].seq)) best = x; return best; }
const GS_peel = (g, h) => h && g.objs[h] && g.objs[h].type === 'tag' ? g.objs[h].obj : h;
function GS_resolve(g, rev, peel = true) {
  if (!rev) return null;
  let m = /^(.*)\^\{tree\}$/.exec(rev);
  if (m) { const c = GS_resolve(g, m[1]); return c && g.objs[c].type === 'commit' ? g.objs[c].tree : null; }
  m = /^([^:]*):(.+)$/.exec(rev);
  if (m) { const c = GS_resolve(g, m[1] || 'HEAD'); return (c && g.objs[c].type === 'commit' && GS_tree(g, c)[m[2]]) || null; }
  m = /^(.*)@\{(\d+)\}$/.exec(rev); if (m) { const nm = m[1] || (g.detached ? 'HEAD' : g.head), log = nm === 'HEAD' || nm === '@' ? g.reflog : (g.blog || {})[nm.replace(/^refs\/heads\//, '')] || []; return log[+m[2]] ? log[+m[2]].sha : null; }
  m = /^(.+?)((?:[~^]\d*)+)$/.exec(rev);
  if (m) {
    let c = GS_resolve(g, m[1]);
    for (const op of m[2].match(/[~^]\d*/g)) {
      if (!c || g.objs[c].type !== 'commit') return null;
      const n = op.length > 1 ? +op.slice(1) : 1;
      if (op[0] === '~') { for (let i = 0; i < n && c; i++) c = g.objs[c].parents[0] || null; } else if (n) c = g.objs[c].parents[n - 1] || null;
    }
    return c;
  }
  if (rev === 'HEAD' || rev === '@') return GS_head(g);
  if (rev === 'ORIG_HEAD') return g.orig;
  for (const r of ['refs/heads/' + rev, 'refs/tags/' + rev, 'refs/remotes/' + rev, rev]) if (g.refs[r]) return peel ? GS_peel(g, g.refs[r]) : g.refs[r];
  if (/^[0-9a-f]{4,40}$/.test(rev)) { const hits = Object.keys(g.objs).filter(h => h.startsWith(rev)); if (hits.length === 1) return hits[0]; }
  return null;
}
const GS_commitish = (g, rev) => { const c = GS_resolve(g, rev); return c && g.objs[c].type === 'commit' ? c : null; };

/* ---------- ignore rules ---------- */
function GS_glob(pat, p) {
  const q = pat.replace(/^\//, '');
  if (q.endsWith('/')) return p.startsWith(q);
  const re = new RegExp('^' + q.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
  return q.includes('/') ? re.test(p) : re.test(p.split('/').pop());
}
function GS_ignoreRule(g, p) {
  const txt = g.work['.gitignore']; if (txt === undefined) return null; let hit = null;
  txt.split('\n').forEach((l, i) => { const t = l.trim(); if (!t || t[0] === '#') return; const neg = t[0] === '!'; if (GS_glob(neg ? t.slice(1) : t, p)) hit = neg ? null : { line: i + 1, pat: t }; });
  return hit;
}

/* ---------- comparing trees ---------- */
const GS_lines = t => t === undefined || t === '' ? [] : t.replace(/\n$/, '').split('\n');
function GS_lcs(a, b) {
  const n = a.length, m = b.length, L = []; for (let i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]);
  return out;
}
function GS_fileDiff(p, aText, bText, aSha, bSha) {
  const ops = GS_lcs(GS_lines(aText), GS_lines(bText)), ch = ops.map((o, k) => o[0] !== ' ' ? k : -1).filter(k => k >= 0);
  let out = 'diff --git a/' + p + ' b/' + p + '\n';
  if (aText === undefined) out += 'new file mode 100644\nindex 0000000..' + GS_short(bSha) + '\n--- /dev/null\n+++ b/' + p + '\n';
  else if (bText === undefined) out += 'deleted file mode 100644\nindex ' + GS_short(aSha) + '..0000000\n--- a/' + p + '\n+++ /dev/null\n';
  else out += 'index ' + GS_short(aSha) + '..' + GS_short(bSha) + ' 100644\n--- a/' + p + '\n+++ b/' + p + '\n';
  if (!ch.length) return out.replace(/\n$/, '');
  const groups = []; let st = Math.max(0, ch[0] - 3), en = Math.min(ops.length - 1, ch[0] + 3);
  for (const k of ch.slice(1)) { if (k - 3 <= en + 1) en = Math.min(ops.length - 1, k + 3); else { groups.push([st, en]); st = Math.max(0, k - 3); en = Math.min(ops.length - 1, k + 3); } }
  groups.push([st, en]);
  const r = (s0, c) => c === 1 ? String(s0) : c === 0 ? (s0 - 1) + ',0' : s0 + ',' + c;
  for (const [s0, e0] of groups) {
    let a = 1, b = 1; for (let k = 0; k < s0; k++) { if (ops[k][0] !== '+') a++; if (ops[k][0] !== '-') b++; }
    const seg = ops.slice(s0, e0 + 1);
    const fn = ops.slice(0, s0).filter(o => o[0] !== '+').map(o => o[1]).reverse().find(l => /^[A-Za-z_$]/.test(l)); // git names the last line above the hunk that looks like a function header
    out += '@@ -' + r(a, seg.filter(o => o[0] !== '+').length) + ' +' + r(b, seg.filter(o => o[0] !== '-').length) + ' @@' + (fn ? ' ' + fn.slice(0, 80) : '') + '\n' + seg.map(o => o[0] + o[1]).join('\n') + '\n';
  }
  return out.replace(/\n$/, '');
}
function GS_stat(g, A, B) {
  let files = 0, ins = 0, del = 0; const rows = [], modes = [];
  for (const p of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
    if (A[p] === B[p]) continue; files++;
    const ops = GS_lcs(GS_lines(GS_text(g, A[p])), GS_lines(GS_text(g, B[p]))), i = ops.filter(o => o[0] === '+').length, d = ops.filter(o => o[0] === '-').length;
    ins += i; del += d; rows.push([p, i + d, '+'.repeat(i) + '-'.repeat(d)]);
    if (!(p in A)) modes.push(' create mode 100644 ' + p); if (!(p in B)) modes.push(' delete mode 100644 ' + p);
  }
  const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const summary = files ? ' ' + pl(files, 'file') + ' changed' + (ins ? ', ' + pl(ins, 'insertion') + '(+)' : '') + (del ? ', ' + pl(del, 'deletion') + '(-)' : '') : '';
  const w = Math.max(0, ...rows.map(x => x[0].length));
  return { files, summary, diffstat: rows.map(x => ' ' + x[0].padEnd(w) + ' | ' + x[1] + ' ' + x[2]).join('\n'), modes };
}
function GS_changes(g) {
  const H = GS_tree(g, GS_head(g)), I = g.index, W = g.work, staged = [], unstaged = [], untracked = [];
  for (const p of [...new Set([...Object.keys(H), ...Object.keys(I)])].sort()) { if (g.conflicts[p]) continue; if (!(p in I)) staged.push(['D', p]); else if (!(p in H)) staged.push(['A', p]); else if (H[p] !== I[p]) staged.push(['M', p]); }
  for (const p of Object.keys(I).sort()) { if (g.conflicts[p]) continue; if (!(p in W)) unstaged.push(['D', p]); else if (GS_blobSha(W[p]) !== I[p]) unstaged.push(['M', p]); }
  const ignored = [];
  for (const p of Object.keys(W).sort()) if (!(p in I) && !g.conflicts[p]) (GS_ignoreRule(g, p) ? ignored : untracked).push(p);
  return { staged, unstaged, untracked, ignored, conflicts: Object.keys(g.conflicts).sort() };
}
const GS_dirty = g => { const c = GS_changes(g); return [...new Set(c.staged.concat(c.unstaged).map(x => x[1]))]; };

/* ---------- moving trees around ---------- */
function GS_checkout(g, from, to) {
  const A = GS_tree(g, from), B = GS_tree(g, to);
  for (const p of Object.keys(A)) if (!(p in B)) { delete g.work[p]; delete g.index[p]; }
  for (const p of Object.keys(B)) if (A[p] !== B[p] || !(p in g.index)) { g.work[p] = GS_text(g, B[p]); g.index[p] = B[p]; }
}
function GS_hardTo(g, c) {
  for (const p of Object.keys(g.index).concat(Object.keys(g.conflicts))) delete g.work[p];
  g.index = {}; g.conflicts = {}; const T = GS_tree(g, c);
  for (const p of Object.keys(T)) { g.index[p] = T[p]; g.work[p] = GS_text(g, T[p]); }
}
function GS_blocked(g, to, verb) {
  const A = GS_tree(g, GS_head(g)), B = GS_tree(g, to);
  const local = GS_dirty(g).filter(p => A[p] !== B[p]), untracked = Object.keys(g.work).filter(p => !(p in g.index) && p in B && GS_blobSha(g.work[p]) !== B[p]);
  if (local.length) return 'error: Your local changes to the following files would be overwritten by ' + verb + ':\n' + local.map(p => '\t' + p).join('\n') + '\nPlease commit your changes or stash them before you ' + (verb === 'checkout' ? 'switch branches' : verb) + '.\nAborting';
  if (untracked.length) return 'error: The following untracked working tree files would be overwritten by ' + verb + ':\n' + untracked.map(p => '\t' + p).join('\n') + '\nPlease move or remove them before you ' + (verb === 'checkout' ? 'switch branches' : verb) + '.\nAborting';
  return null;
}
// Three-way merge of one file, line by line when the line counts match; otherwise the whole file.
function GS_merge3(base, ours, theirs, label, oursLabel = 'HEAD') {
  if (ours === theirs) return { text: ours }; if (base === ours) return { text: theirs }; if (base === theirs) return { text: ours };
  const B = GS_lines(base), O = GS_lines(ours), T = GS_lines(theirs);
  if (base !== undefined && ours !== undefined && theirs !== undefined && B.length === O.length && B.length === T.length) {
    const out = []; let conflict = false, run = null;
    const flush = () => { if (run) { out.push('<<<<<<< ' + oursLabel, ...run.o, '=======', ...run.t, '>>>>>>> ' + label); run = null; } };
    for (let i = 0; i < B.length; i++) {
      if (O[i] === T[i] || T[i] === B[i]) { flush(); out.push(O[i]); } else if (O[i] === B[i]) { flush(); out.push(T[i]); }
      else { conflict = true; run = run || { o: [], t: [] }; run.o.push(O[i]); run.t.push(T[i]); }
    }
    flush(); return { text: out.join('\n') + '\n', conflict };
  }
  return { text: '<<<<<<< ' + oursLabel + '\n' + O.map(x => x + '\n').join('') + '=======\n' + T.map(x => x + '\n').join('') + '>>>>>>> ' + label + '\n', conflict: true };
}
function GS_mergeTrees(g, baseC, oursC, theirsC, label, oursLabel) {
  const B = GS_tree(g, baseC), O = GS_tree(g, oursC), T = GS_tree(g, theirsC), tree = {}, conflicts = {}, msgs = [];
  for (const p of [...new Set([...Object.keys(B), ...Object.keys(O), ...Object.keys(T)])].sort()) {
    const b = B[p], o = O[p], t = T[p];
    if (o === t) { if (o) tree[p] = o; continue; } if (b === o) { if (t) tree[p] = t; continue; } if (b === t) { if (o) tree[p] = o; continue; }
    msgs.push('Auto-merging ' + p);
    const r = GS_merge3(GS_text(g, b), GS_text(g, o), GS_text(g, t), label, oursLabel);
    if (r.conflict) { conflicts[p] = r.text; msgs.push('CONFLICT (content): Merge conflict in ' + p); if (o) tree[p] = o; } else tree[p] = GS_putBlob(g, r.text);
  }
  return { tree, conflicts, msgs };
}
const GS_applyConflicts = (g, tree, conflicts) => { for (const p of Object.keys(tree)) { g.index[p] = tree[p]; } for (const [p, text] of Object.entries(conflicts)) { g.work[p] = text; g.conflicts[p] = true; } };

/* ---------- log and graph ---------- */
function GS_decor(g, c) {
  const out = [], headRef = g.detached ? null : 'refs/heads/' + g.head;
  if (GS_head(g) === c) out.push(g.detached ? 'HEAD' : 'HEAD -> ' + g.head);
  for (const [r, h] of Object.entries(g.refs).sort().reverse()) {
    if (r === headRef && !g.detached && GS_head(g) === c) continue;
    if (r.startsWith('refs/heads/') && h === c) out.push(r.slice(11));
    else if (r.startsWith('refs/remotes/') && h === c) out.push(r.slice(13));
    else if (r.startsWith('refs/tags/') && GS_peel(g, h) === c) out.push('tag: ' + r.slice(10));
  }
  return out.length ? ' (' + out.join(', ') + ')' : '';
}
// --graph implies --topo-order: no parent before all its children, and a merge's later parents first (git pops a LIFO stack).
function GS_topo(g, list) {
  const inset = new Set(list), deg = new Map(list.map(c => [c, 0])), out = [];
  for (const c of list) for (const p of g.objs[c].parents) if (inset.has(p)) deg.set(p, deg.get(p) + 1);
  const st = list.filter(c => !deg.get(c)).reverse();
  while (st.length) { const c = st.pop(); out.push(c); for (const p of g.objs[c].parents) if (inset.has(p)) { deg.set(p, deg.get(p) - 1); if (!deg.get(p)) st.push(p); } }
  return out;
}
function GS_revList(g, tips, excl) {
  const X = new Set(); for (const e of excl) for (const a of GS_anc(g, e)) X.add(a);
  const all = new Set(); for (const t of tips) for (const a of GS_anc(g, t)) if (!X.has(a)) all.add(a);
  return [...all].sort((a, b) => g.objs[b].seq - g.objs[a].seq);
}
function GS_graph(g, list, line) {
  const lanes = [], out = [];
  for (const c of list) {
    let col = lanes.indexOf(c); if (col < 0) { col = lanes.length; lanes.push(c); }
    const ps = g.objs[c].parents.filter(p => list.includes(p));
    const mark = lanes.map((x, i) => i === col ? '*' : '|').join(' ');
    out.push(mark + (ps.length > 1 ? '  ' : '') + ' ' + line(c));
    if (ps.length) lanes[col] = ps[0]; else lanes.splice(col, 1);
    if (ps.length > 1) { if (!lanes.includes(ps[1])) { lanes.splice(col + 1, 0, ps[1]); out.push(lanes.map((x, i) => i === col ? '|\\' : i === col + 1 ? '' : '|').filter(x => x !== '').join(' ') + '  '); } }
    for (let i = lanes.length - 1; i > 0; i--) { const j = lanes.indexOf(lanes[i]); if (j < i) { lanes.splice(i, 1); out.push(lanes.map((x, k) => k === j ? '|/' : '|').join(' ').replace(/\|\/ \|/, '|/|') + '  '); } }
  }
  return out.join('\n').replace(/^\*  /gm, '*  ');
}
const GS_indent = msg => msg.split('\n').map(l => '    ' + l).join('\n'); // git indents every message line, blank ones too
const GS_long = (g, c, decorate) => 'commit ' + c + (decorate ? GS_decor(g, c) : '') + '\n' + (g.objs[c].parents.length > 1 ? 'Merge: ' + g.objs[c].parents.map(GS_short).join(' ') + '\n' : '') + 'Author: ' + GS_WHO + '\nDate:   ' + GS_DATESTR + '\n\n' + GS_indent(g.objs[c].msg);
// One commit in a named log format (--pretty=<name>). opts: { abbrev, decorate }.
function GS_pretty(g, c, style, o = {}) {
  const ob = g.objs[c], id = o.abbrev ? GS_short(c) : c, dec = o.decorate ? GS_decor(g, c) : '', subj = GS_subj(g, c);
  const hdr = 'commit ' + id + dec + '\n' + (ob.parents.length > 1 ? 'Merge: ' + ob.parents.map(GS_short).join(' ') + '\n' : '');
  if (style === 'oneline') return id + dec + ' ' + subj;
  if (style === 'short') return hdr + 'Author: ' + GS_WHO + '\n\n    ' + subj;
  if (style === 'full') return hdr + 'Author: ' + GS_WHO + '\nCommit: ' + GS_WHO + '\n\n' + GS_indent(ob.msg);
  if (style === 'fuller') return hdr + 'Author:     ' + GS_WHO + '\nAuthorDate: ' + GS_DATESTR + '\nCommit:     ' + GS_WHO + '\nCommitDate: ' + GS_DATESTR + '\n\n' + GS_indent(ob.msg);
  if (style === 'raw') return 'commit ' + id + '\ntree ' + ob.tree + '\n' + ob.parents.map(x => 'parent ' + x + '\n').join('') + 'author ' + GS_WHO + ' ' + GS_DATE + ' +0000\ncommitter ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + GS_indent(ob.msg);
  return hdr + 'Author: ' + GS_WHO + '\nDate:   ' + GS_DATESTR + '\n\n' + GS_indent(ob.msg);
}
// --format=<string>: the placeholders git documents under "PRETTY FORMATS" that need no clock or terminal.
const GS_PRETTY_NAMES = ['oneline', 'short', 'medium', 'full', 'fuller', 'raw'];
function GS_expand(g, c, fmt, o = {}) {
  const ob = g.objs[c], dec = o.decorate ? GS_decor(g, c) : '', body = ob.msg.split('\n').slice(2).join('\n'), [name, mail] = ['You', 'you@example.com'];
  const map = { H: c, h: GS_short(c), T: ob.tree, t: GS_short(ob.tree), P: ob.parents.join(' '), p: ob.parents.map(GS_short).join(' '), an: name, ae: mail, aE: mail, cn: name, ce: mail, cE: mail,
    ad: GS_DATESTR, cd: GS_DATESTR, aD: 'Sat, 6 Dec 2025 05:46:40 +0000', cD: 'Sat, 6 Dec 2025 05:46:40 +0000', ai: '2025-12-06 05:46:40 +0000', ci: '2025-12-06 05:46:40 +0000', aI: '2025-12-06T05:46:40Z', cI: '2025-12-06T05:46:40Z',
    as: '2025-12-06', cs: '2025-12-06', at: String(GS_DATE), ct: String(GS_DATE), s: GS_subj(g, c), b: body ? body + '\n' : '', B: ob.msg + '\n', n: '\n', '%': '%', d: dec, D: dec.replace(/^ \(|\)$/g, ''), e: '' };
  return fmt.replace(/%(C\([^)]*\)|C(?:red|green|blue|yellow|cyan|magenta|white|black|reset)|an|ae|aE|ad|aD|ai|aI|as|at|cn|ce|cE|cd|cD|ci|cI|cs|ct|H|h|T|t|P|p|s|b|B|n|d|D|e|%)/g, (m, k) => (/^C/.test(k) ? '' : map[k]));
}
// What a commit changed against its first parent: sorted [status, path] pairs, and as a patch.
function GS_changed(g, c) { const A = GS_tree(g, g.objs[c].parents[0]), B = GS_tree(g, c); return [...new Set([...Object.keys(A), ...Object.keys(B)])].sort().filter(x => A[x] !== B[x]).map(x => [!(x in A) ? 'A' : !(x in B) ? 'D' : 'M', x, A[x], B[x]]); }
const GS_patch = (g, c) => GS_changed(g, c).map(([, x, a, b]) => GS_fileDiff(x, GS_text(g, a), GS_text(g, b), a, b)).join('\n');

/* ---------- small shell helpers ---------- */
function GS_argv(line) {
  const out = []; let cur = '', q = null, any = false;
  for (const ch of line) { if (q) { if (ch === q) q = null; else cur += ch; continue; } if (ch === '"' || ch === '\'') { q = ch; any = true; continue; } if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; } cur += ch; }
  if (cur || any) out.push(cur); return out;
}
const GS_fail = (s, text, code) => { s.exit = code; return { err: text }; };
const GS_ok = (s, text) => { s.exit = 0; return text; };
