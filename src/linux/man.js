// man, whatis, apropos, tldr and `CMD --help` for the Linux playground, made from the course's command dictionary (commands.js),
// laid out like real man pages so the read-the-manual lesson teaches the real thing. Importing this file registers them with the engine.
// The VM (web-01) has the manuals; containers, like real images, ship none (man: not found), but their tools still answer --help.
import { SH } from './engine.js';
import { CMDS } from './commands.js';

const strip = t => String(t).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/`([^`]+)`/g, '$1');
const first = t => strip(t).split(/(?<=\.)\s/)[0].replace(/\.$/, '');
const nameLine = e => (e.man || first(e.what).split(/: | — /)[0]).replace(/^./, c => c.toLowerCase()); // NAME: one short line, as whatis and apropos print it
const wrap = (t, ind, w = 74) => { const out = []; let l = ''; for (const word of strip(t).split(/\s+/)) { if (l && (ind + l + ' ' + word).length > w) { out.push(ind + l); l = word; } else l = l ? l + ' ' + word : word; } if (l) out.push(ind + l); return out.join('\n'); };
// Shell builtins have no page of their own (bash documents them in `help`); echo, pwd, printf, which and [ also exist as programs, so they keep theirs.
const BUILTIN = new Set(['cd', 'exit', 'alias', 'type', 'source', '.', 'history', 'umask', 'set', 'for', 'while', 'read', 'jobs', ':']);
const SEC8 = new Set(['ip', 'ss', 'sudo', 'ping', 'apt', 'lsof']); // administration commands live in section 8
const TITLE = { 1: 'User Commands', 5: 'File Formats', 8: 'System Administration' };

// Pages that are not commands in the course: config file formats (section 5), and the passwd command, so `man passwd` vs `man 5 passwd` can be seen.
const FILES = {
  'passwd(1)': { what: 'Changes a user\'s password. Run as yourself to change your own; root can change anyone\'s.', use: 'passwd [options] [LOGIN]',
    flags: [['-l', 'lock the account'], ['-S', 'show the account status']], also: ['passwd(5)', 'chage(1)'] },
  'passwd(5)': { what: 'The password file. /etc/passwd lists every account, one per line, as seven fields separated by colons: name:password:UID:GID:comment:home:shell. The password field is x: the real hash is in /etc/shadow, which only root can read.',
    use: 'name:x:UID:GID:comment:home:shell', flags: [['name', 'the login name'], ['x', 'the password lives in /etc/shadow'], ['UID', 'the user ID; 0 is root'], ['GID', 'the primary group ID'], ['comment', 'full name or notes (GECOS)'], ['home', 'the home directory'], ['shell', 'the login shell; /usr/sbin/nologin means no logins']],
    ex: [['grep deploy /etc/passwd', 'one account\'s line'], ['cut -d: -f1,7 /etc/passwd', 'every name and its shell']], also: ['passwd(1)', 'getent(1)', 'id(1)'] },
  'os-release(5)': { what: 'Operating system identification. /etc/os-release is a list of KEY=value lines naming the distribution.', use: 'KEY="value"',
    flags: [['NAME', 'the distribution, e.g. Ubuntu'], ['VERSION_ID', 'its version, e.g. 24.04'], ['ID', 'a short lowercase id scripts can test, e.g. ubuntu or alpine']], ex: [['cat /etc/os-release', 'which distro is this?']], also: ['uname(1)'] },
  'resolv.conf(5)': { what: 'Resolver configuration. /etc/resolv.conf tells programs which DNS server to ask and how to complete short names.', use: 'nameserver IP | search DOMAIN… | options ndots:N',
    flags: [['nameserver', 'the DNS server to ask'], ['search', 'domains tried after a short name'], ['options ndots:N', 'a name with fewer than N dots is tried with the search domains first (Kubernetes uses 5)']], ex: [['cat /etc/resolv.conf', 'who answers DNS here?']], also: ['nslookup(1)', 'getent(1)'] },
};
// Every page: 'name(section)' → { name, sec, e }
const PAGES = {};
for (const [n, e] of Object.entries(CMDS)) if (/^[a-z]/.test(n) && !BUILTIN.has(n)) PAGES[`${n}(${SEC8.has(n) ? 8 : 1})`] = { name: n, sec: SEC8.has(n) ? 8 : 1, e };
for (const [k, e] of Object.entries(FILES)) { const [, n, s] = /^(.+)\((\d)\)$/.exec(k); PAGES[k] = { name: n, sec: +s, e }; }
const find = (name, sec) => Object.values(PAGES).filter(p => p.name === name && (!sec || p.sec === +sec)).sort((a, b) => a.sec - b.sec);
const ref = n => /\(\d\)$/.test(n) ? n : find(n)[0] ? `${n}(${find(n)[0].sec})` : n;

export function manPage({ name, sec, e }) {
  const id = `${name.toUpperCase()}(${sec})`, row = (l, m, r) => { const g = Math.max(2, 74 - l.length - m.length - r.length); return l + ' '.repeat(g >> 1) + m + ' '.repeat(g - (g >> 1)) + r; };
  const L = [row(id, TITLE[sec], id), ''];
  L.push('NAME', `       ${name} - ${nameLine(e)}`, '', 'SYNOPSIS', `       ${e.use}`, '', 'DESCRIPTION', wrap(e.what, '       '));
  if (e.sub?.length) L.push('', 'COMMANDS', ...e.sub.flatMap(([a, b]) => [`       ${a.replace(/\|/g, ', ')}`, wrap(b, '              '), '']).slice(0, -1));
  if (e.flags?.length) L.push('', sec === 5 ? 'FIELDS' : 'OPTIONS', ...e.flags.map(([a, b]) => a.length < 6 ? ('       ' + a.padEnd(7) + wrap(b, '              ').trimStart()) : `       ${a}\n${wrap(b, '              ')}`));
  if (e.ex?.length) L.push('', 'EXAMPLES', ...e.ex.flatMap(([c, d]) => [`       $ ${c}`, wrap(d, '              ')]));
  if (e.trap) L.push('', 'NOTES', wrap(e.trap, '       '));
  if (e.also?.length) L.push('', 'SEE ALSO', `       ${e.also.map(ref).join(', ')}`);
  L.push('', row('Linux Dojo', '', id));
  return L.join('\n') + '\n';
}
const oneLine = p => `${(p.name + ' (' + p.sec + ')').padEnd(20)} - ${nameLine(p.e)}`;

const { C } = SH, BINS = ['man', 'whatis', 'apropos', 'tldr'];
const apropos = (x, words) => { const hits = Object.values(PAGES).filter(p => words.some(w => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(p.name + ' ' + nameLine(p.e)))); if (!hits.length) { x.e(`${words.join(' ')}: nothing appropriate.\n`); return 1; } x.o(hits.map(oneLine).join('\n') + '\n'); return 0; };
const whatis = (x, names) => { let code = 0; for (const n of names) { const ps = find(n); if (!ps.length) { x.e(`${n}: nothing appropriate.\n`); code = 16; } else x.o(ps.map(oneLine).join('\n') + '\n'); } return code; };
C.man = x => {
  const a = x.argv;
  if (a[0] === '-k') return a[1] ? apropos(x, a.slice(1)) : (x.e('apropos what?\n'), 1);
  if (a[0] === '-f') return a[1] ? whatis(x, a.slice(1)) : (x.e('whatis what?\n'), 1);
  const sec = /^[1-8]$/.test(a[0] || '') ? a.shift() : null, name = a[0];
  if (!name) { x.e(sec ? `No manual entry for ${sec}\n` : 'What manual page do you want?\nFor example, try \'man man\'.\n'); return 1; }
  const p = find(name, sec)[0];
  if (!p) { x.e(sec && find(name).length ? `No manual entry for ${name} in section ${sec}\n` : `No manual entry for ${name}\n`); return 16; }
  x.o(manPage(p));
  if (!x.notty) x.e('[dojo] A real terminal shows this in a pager: Space / b page, /word search, n next, G end, q quit.\n');
  return 0;
};
C.whatis = x => x.argv.length ? whatis(x, x.argv) : (x.e('whatis what?\n'), 1);
C.apropos = x => x.argv.length ? apropos(x, x.argv) : (x.e('apropos what?\n'), 1);
C.tldr = x => {
  const n = x.argv[0], e = CMDS[n]; if (!n) { x.e('Usage: tldr COMMAND\n'); return 1; }
  if (!e?.ex?.length) { x.e(`Page \`${n}\` not found. Try \`man ${n}\` or \`${n} --help\`.\n`); return 1; }
  x.o(`\n  ${n}\n\n  ${first(e.what)}.\n\n` + e.ex.map(([c, d]) => `  - ${strip(d).replace(/^./, s => s.toUpperCase())}:\n\n    ${c}\n`).join('\n') + '\n');
  return 0;
};
// CMD --help: the short usage every GNU tool prints (BusyBox prints its banner first). Shell builtins are not wrapped: `echo --help` stays echo.
for (const [n, e] of Object.entries(CMDS)) {
  const run = C[n]; if (!run || BINS.includes(n)) continue;
  C[n] = x => {
    const i = x.argv.indexOf('--help'), end = x.argv.indexOf('--'); if (i < 0 || (end >= 0 && end < i)) return run(x); // after --, --help is an argument
    x.o((x.h.flavor === 'busybox' ? 'BusyBox v1.36.1 (2024-06-10 07:11:47 UTC) multi-call binary.\n\n' : '') + `Usage: ${e.use}\n${first(e.what)}.\n\n` + (e.flags || []).map(([f, d]) => `  ${f.padEnd(18)} ${strip(d)}`).join('\n') + ((e.flags || []).length ? '\n' : '') + (x.h.flavor === 'busybox' ? '' : `\nFull documentation: man ${n}\n`));
    return 0;
  };
}
// the VM has the manuals (old saved worlds too); containers do not
const withMan = w => { const h = w?.hosts?.['web-01']; if (h) for (const b of BINS) if (!h.bins.includes(b)) h.bins.push(b); return w; };
const newWorld = SH.newWorld, load = SH.load;
SH.newWorld = (...a) => withMan(newWorld(...a)); SH.load = (...a) => withMan(load(...a));
export { PAGES };
