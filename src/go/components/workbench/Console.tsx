// Output (types along with the playhead) / Problems / Heap, under the editor.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { useBench, useStep, type Bench } from './bench';
import { escapeTool } from './tools';

type Tab = 'output' | 'problems' | 'allocs';
const plural = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');

type Line = { text: string; cls: string };
type Explained = { i: number; title?: string; body?: string };
// The lines on screen, as the terminal's explainer sees them (src/terminal/explain, tool `go`).
function linesOf(b: Bench): Line[] {
  const cur = b.cur, p = b.player, r = b.result;
  if (!cur || !p?.trace) return [{ text: 'ready — press Run', cls: 'meta' }];
  const out = String(cur.s.stdout ?? cur.s.output ?? ''), finished = cur.i === p.len - 1, stderr = r?.stderr?.trimEnd();
  const split = (t: string, cls: string) => t.replace(/\n$/, '').split('\n').map((text) => ({ text, cls }));
  const lines = out ? split(out, 'out') : [];
  if (!finished) return lines;
  if (stderr && (r?.exitStatus || r?.code)) {
    lines.push(...split(stderr, 'err'));
    if (!/exit status \d+$/.test(stderr)) lines.push({ text: 'exit status ' + (r?.exitStatus || 1), cls: 'meta' });
  } else lines.push({ text: 'program exited', cls: 'meta' });
  return lines;
}

function Output({ b }: { b: Bench }) {
  useStep(b);
  const ref = useRef<HTMLPreElement>(null);
  const [x, setX] = useState<Explained | null>(null);
  const lines = linesOf(b), running = !!b.cur && !!b.player?.trace && b.cur.i !== b.player.len - 1;
  useEffect(() => { if (ref.current && !x) ref.current.scrollTop = ref.current.scrollHeight; });
  const key = lines.map((l) => l.text).join('\n');
  useEffect(() => setX(null), [key]); // a new run or step: the old explanation no longer fits
  const open = async (i: number) => {
    if (x?.i === i) { setX(null); return; }
    const lib = await import('../../../terminal/explain/index.js');
    const r = lib.explain({ cmd: 'go run main.go', prompt: '$', out: lines, i, col: 0 });
    setX({ i, title: r?.title ? lib.md(r.title) : 'What this line means', body: r?.body ? lib.md(r.body) : 'This line has no explanation yet.' });
  };
  const click = (e: React.MouseEvent) => {
    if (String(getSelection() || '') || (e.target as HTMLElement).closest('.go-x')) return; // selecting text to copy it, or reading the panel
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (el) open(Number(el.dataset.i)); else setX(null);
  };
  const key2 = (e: React.KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(Number(el.dataset.i)); }
    if (e.key === 'Escape') setX(null);
  };
  const panel = x && <div className="go-x" role="dialog" aria-label="What this line means" ref={(n) => { const pre = ref.current, ln = n?.previousElementSibling; if (pre && ln) pre.scrollTop += ln.getBoundingClientRect().top - pre.getBoundingClientRect().top - 6; }}>
    <div className="go-x-h"><b dangerouslySetInnerHTML={{ __html: x.title || '' }} /><button type="button" className="go-x-close" aria-label="Close the explanation" onClick={() => setX(null)}>×</button></div>
    <p dangerouslySetInnerHTML={{ __html: x.body || '' }} />
  </div>;
  return <pre className="console-body scroll" id="console-body" role="tabpanel" aria-live="polite" aria-description="Click a line to explain it" ref={ref} onClick={click} onKeyDown={key2}>
    <span className="prompt">$</span> <span className="meta">{b.player?.trace ? 'go run main.go' : ''}</span>{b.player?.trace ? '\n' : null}
    {lines.map((l, i) => <span key={i}>
      <span data-i={i} tabIndex={0} title="Click to explain this line" className={'ln ' + l.cls + (x?.i === i ? ' ln-x' : '')}>{l.text}</span>{x?.i === i ? panel : i < lines.length - 1 ? '\n' : ''}
    </span>)}
    {running ? <span className="caret" /> : null}
  </pre>;
}

export function Console({ b }: { b: Bench }) {
  useBench(b);
  const [tab, setTab] = useState<Tab>('output'), [collapsed, setCollapsed] = useState(false);
  const objects = b.allocs.reduce((n, x) => n + x.objects, 0), moved = b.allocs.reduce((n, x) => n + x.moved.length, 0);
  const focus = (line: number) => b.editor?.focusLine(line);
  const tabBtn = (id: Tab, label: string, count = 0, title?: string) => (
    <button className="tab" role="tab" id={'tab-' + id} type="button" aria-selected={tab === id} aria-controls="console-body" title={title} onClick={() => setTab(id)}>
      {label}{count ? <span className="count" id={id === 'allocs' ? 'alloc-count' : 'problem-count'}>{count}</span> : null}
    </button>
  );
  return (
    <div className={'console' + (collapsed ? ' collapsed' : '')} id="console">
      <div className="console-head">
        <div role="tablist" aria-label="Console" style={{ display: 'flex' }}>
          {tabBtn('output', 'Output')}
          {tabBtn('problems', 'Problems', b.problems.length)}
          {tabBtn('allocs', 'Heap', objects, 'What lands on the heap, line by line (teaching model)')}
        </div>
        <span className="spacer" />
        {b.exit && <span className={b.exit.cls} id="exit-chip">{b.exit.text}</span>}
        <button className="icon-btn" id="console-toggle" type="button" aria-label="Collapse console" aria-expanded={!collapsed} style={{ width: 26, height: 26 }} onClick={() => setCollapsed((c) => !c)}>
          <Icon name="chevron" style={{ transform: collapsed ? 'rotate(-90deg)' : 'rotate(90deg)' }} />
        </button>
      </div>
      {tab === 'output' ? <Output b={b} /> : (
        <pre className="console-body scroll" id="console-body" role="tabpanel" aria-live="polite">
          {tab === 'problems' ? (b.problems.length
            ? b.problems.map((d, k) => <button key={k} className="problem" type="button" onClick={() => focus(d.line)}>● main.go:{d.line}:{d.column || 1}  {d.message}</button>)
            : <span className="meta">No problems. The checker found nothing to fix.</span>)
          : <>
            {b.allocs.length ? <>
              <span className="meta">{plural(objects, 'heap object')} drawn, {plural(moved, 'variable')} moved to the heap (simplified model). Busiest lines first:</span>{'\n'}
              {b.allocs.map((x) => <button key={x.line} className="problem heap-line" type="button" onClick={() => focus(x.line)}>
                main.go:{x.line}  {x.objects ? plural(x.objects, 'object') : ''}{x.moved.map((m) => (x.objects ? ' · ' : '') + m.diagnostic + ': ' + m.reason).join('')}
              </button>)}
            </> : <span className="meta">{b.player?.trace ? 'Nothing on the heap. Everything stayed on the stack.' : 'Run the program to see what lands on the heap.'}</span>}
            {b.player?.trace && <>{'\n'}<button className="btn sm" type="button" onClick={() => escapeTool(b)}>Compare with the real Go compiler…</button></>}
          </>}
        </pre>
      )}
    </div>
  );
}
