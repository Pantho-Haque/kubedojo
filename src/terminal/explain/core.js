// "Click any output line to explain it": the engine. Pure (no DOM), so scripts/explain.test.mjs runs it on real simulator output.
//
// explainWith(tools, ctx) → { title, body, rows?, tool } | null
//   ctx: { cmd: the command line that printed it, prompt, out: [{ text, cls }] (that command's whole output), i: the clicked line, col: the
//          character column clicked, or -1 }
//
// A tool (src/terminal/explain/tools/<id>.js) is data, plus an optional function for odd formats:
//   {
//     id: 'kubectl',
//     cmd: /^kubectl\b/,                  which command lines it explains (tested against ctx.cmd with sudo/env/time prefixes removed)
//     prompt?: /=#\s*$/,                  or which prompts (psql's `lab=#`: the line is SQL, not a command name)
//     tables?: [{                          aligned-column output (kubectl get, docker ps, ps, helm list, psql…)
//       cmd?: /get\s+pods?\b/,             only for these command lines
//       head: ['NAME', 'READY'],           the header must contain these column names (in any order)
//       title?: 'A pod',                   what one row is
//       cols: { READY: 'what it means' | { what: 'what it means', values: [[/^0\//, 'what this value means'], …] } }
//     }],
//     lines?: [[/regex/, 'meaning, with $1 for groups'], …],   any other line; the first match wins
//     explain?(ctx, h) → result | null,   for formats the data cannot describe (h: the helpers below)
//                                          may return { delegate: 'inner command' } for wrappers (`docker exec web env`,
//                                          `kubectl exec pod -- ps`): the inner command's tool explains the line instead
//     fallback?(ctx, h) → result | null,  a general explanation, tried only after every tool's specific knowledge said nothing
//   }
// Text in a tool is markdown-lite: `code` and **bold**. Values copied from the output are escaped by the renderer, never trusted.

const PREFIX = /^\s*(?:(?:sudo|time|env|nohup|exec)\s+(?:-\S+\s+)*(?=[\w./~$-])|[A-Z_][A-Z0-9_]*=\S*\s+)+/; // only before a command: `env | grep X` is env itself // `sudo -E FOO=1 kubectl …` explains like `kubectl …`
export const bare = cmd => String(cmd || '').replace(PREFIX, '').trim();

// A header line: words in capitals (CONTAINER ID, APP VERSION, %CPU), split by 2+ spaces, or a psql header with | and a ---+--- rule under it.
const HEAD_CELL = /^[A-Z%#][A-Z0-9%#()/_.\-:]*(?: [A-Z][A-Z0-9()/_.\-:]*)*$/;
export function columns(line) {
  const out = []; const re = /\S+(?: \S+)*/g; let m;
  while ((m = re.exec(line))) out.push({ name: m[0], at: m.index });
  return out;
}
export function isHeader(line) {
  const c = columns(line); return c.length >= 2 && c.every(x => HEAD_CELL.test(x.name)) && !/^[A-Z]+:/.test(line.trim());
}
const isRule = t => /^[-+=| ]{3,}$/.test(t) && /-{3}/.test(t); // psql's ----+----, or a --- underline
const pipeCells = t => t.split('|').map(s => s.trim());

// The table this line belongs to: the nearest header above it in the same command's output, with the cells of this line.
// heads: the column-name lists the tool knows, so a header that is not in capitals (df's "Filesystem  Size  Used") is found too.
const known = (t, heads) => { const names = columns(t).map(c => c.name); return heads.some(h => h.length >= 2 && h.every(n => names.includes(n))); };
export function tableAt(out, i, heads = []) {
  for (let j = i; j >= 0; j--) {
    const t = out[j].text;
    if (j < i && !t.trim()) return null; // a blank line ends a table
    if (t.includes('|') && out[j + 1] && isRule(out[j + 1].text)) { // psql: header | header, then ----+----
      const head = pipeCells(t).map(s => s.toUpperCase());
      if (j === i) return { head, cells: null, header: true, kind: 'pipe', names: pipeCells(t) };
      if (j + 1 === i) return { head, cells: null, header: true, rule: true, kind: 'pipe', names: pipeCells(t) };
      return { head, cells: pipeCells(out[i].text), kind: 'pipe', names: pipeCells(t) };
    }
    if (isHeader(t) || known(t, heads)) {
      const cols = columns(t), head = cols.map(c => c.name);
      if (j === i) return { head, cells: null, header: true, kind: 'cols', cols };
      const row = out[i].text, cells = cols.map((c, k) => row.slice(c.at, k + 1 < cols.length ? cols[k + 1].at : undefined).trim());
      // a right-aligned first column (ps: "  PID") or a cell wider than its header: take whole words by position instead
      return { head, cells: realign(row, cols, cells), kind: 'cols', cols };
    }
  }
  return null;
}
function realign(row, cols, cells) {
  const words = columns(row); if (words.length !== cols.length) return cells;
  return words.map(w => w.name); // one word group per column: the clean case (most kubectl/docker/helm rows)
}

const sub = (s, m) => String(s).replace(/\$(\d)/g, (_, n) => m[n] ?? '');
const colText = (def, v) => {
  if (!def) return null; if (typeof def === 'string') return { what: def };
  let val = null; for (const [re, t] of def.values || []) { const m = re instanceof RegExp ? re.exec(v) : (v === re ? [v] : null); if (m) { val = sub(t, m); break; } }
  return { what: def.what, val };
};

export function explainWith(tools, ctx, depth = 0) {
  const line = ctx.out[ctx.i]; if (!line || !line.text.trim()) return null;
  const cmd = bare(ctx.cmd), c = { ...ctx, cmd }, h = { tableAt, columns, isHeader, bare };
  const mine = tools.filter(t => (t.cmd && t.cmd.test(cmd)) || (t.prompt && t.prompt.test(ctx.prompt || '')));
  for (const t of [...mine, ...tools.filter(x => x.any && !mine.includes(x))]) {
    const r = explainTool(t, c); if (!r) continue;
    if (r.delegate) { if (depth < 3 && r.delegate !== cmd) { const d = explainWith(tools, { ...ctx, cmd: r.delegate }, depth + 1); if (d) return d; } continue; }
    return { ...r, tool: t.id };
  }
  for (const t of mine) { const r = t.fallback?.(c, h); if (r) return { ...r, tool: t.id }; }
  return null;
}

function explainTool(t, ctx) {
  if (t.explain) { const r = t.explain(ctx, { tableAt, columns, isHeader, bare }); if (r) return r; }
  const line = ctx.out[ctx.i].text;
  for (const [re, text] of t.lines || []) { const m = re.exec(line); if (m) return { title: t.title || null, body: sub(text, m) }; }
  const tb = tableAt(ctx.out, ctx.i, (t.tables || []).map(s => s.head));
  if (tb) {
    const spec = (t.tables || []).find(s => (!s.cmd || s.cmd.test(ctx.cmd)) && s.head.every(h => tb.head.includes(h)));
    if (spec) {
      const name = k => (tb.names ? tb.names[k] : tb.head[k]);
      if (tb.header) return { title: tb.rule ? 'The line under the column names' : 'The column names', body: tb.rule ? 'Only a rule that separates the column names from the rows.' : spec.about || ('Each row below is ' + (spec.title ? spec.title.replace(/^./, c => c.toLowerCase()) : 'one item') + '. Click a row to read its values.'), rows: tb.head.map((h, k) => [name(k), null, colText(spec.cols[h], '')?.what || null]) };
      const rows = tb.head.map((h, k) => { const c = colText(spec.cols[h], tb.cells[k] ?? ''); return [name(k), tb.cells[k] ?? '', c ? [c.what, c.val].filter(Boolean).join(' ') : null]; });
      const at = ctx.col >= 0 && tb.cols ? tb.cols.findLastIndex(c => c.at <= ctx.col) : -1;
      return { title: spec.title || 'One row', body: spec.row ? sub(spec.row, tb.cells) : null, rows, focus: at };
    }
  }
  return null;
}

// markdown-lite for tool text (trusted, ours): escape, then `code` and **bold**
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
