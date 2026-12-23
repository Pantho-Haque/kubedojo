// Your profile: who you are (when signed in), everything you have done across the site, and your data: sync it,
// download it, reset it, sign out, or delete the account. Signed out, it shows this browser's progress and how to sign in.
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePageMeta } from '../components/usePageMeta.js';
import { metaFor } from '../site/meta.js';
import { categories, courseBySlug, courses, paths } from '../academy/data.js';
import { earned } from '../academy/cert/cert.js';
import { resetAcademy, resetCourse, useProgress } from '../academy/progress.js';
import { posts } from '../blog/data.js';
import { readSet } from '../blog/progress.js';
import { Avatar } from '../account/AccountButton.jsx';
import { useOffline } from '../site/offline.js';
import { deleteAccount, devSignInHref, displayName, exportData, saveDisplayName, signInHref, signOut, syncNow, useAccount } from '../account/sync.js';

const day = t => (t ? new Date(t).toLocaleDateString([], { dateStyle: 'medium' }) : '—');
const ago = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : day(t); };
const SIGNIN_ERRORS = { cancelled: 'Sign-in was cancelled.', expired: 'That sign-in took too long. Try again.', failed: 'Google sign-in did not work.' };

// A second click confirms (no browser dialog).
function Confirm({ label, yes = 'Yes, reset', onYes, className = 'btn btn-sm' }) {
  const [armed, setArmed] = useState(false);
  return armed
    ? <span className="pf-confirm"><button type="button" className="btn btn-sm pf-danger" onClick={() => { setArmed(false); onYes(); }}>{yes}</button><button type="button" className="btn btn-sm" onClick={() => setArmed(false)}>Keep it</button></span>
    : <button type="button" className={className} onClick={() => setArmed(true)}>{label}</button>;
}

function NameEditor({ me }) {
  const [editing, setEditing] = useState(false), [value, setValue] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const save = async v => { setBusy(true); setErr(''); try { await saveDisplayName(v); setEditing(false); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!editing) return (
    <div className="pf-name">
      <h1>{displayName(me)}</h1>
      <button type="button" className="btn btn-sm" onClick={() => { setValue(displayName(me)); setEditing(true); }}>Edit name</button>
    </div>
  );
  return (
    <form className="pf-name-form" onSubmit={e => { e.preventDefault(); save(value); }}>
      <label htmlFor="pf-name">Display name</label>
      <div className="pf-row">
        <input id="pf-name" value={value} onChange={e => setValue(e.target.value)} maxLength={60} required autoFocus autoComplete="nickname" />
        <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>Save</button>
        <button type="button" className="btn btn-sm" onClick={() => setEditing(false)}>Cancel</button>
      </div>
      {me.display_name && me.name && <button type="button" className="pf-link" onClick={() => save(null)} disabled={busy}>Use my Google name ({me.name})</button>}
      {err && <p className="pf-error" role="alert">{err}</p>}
    </form>
  );
}

function AccountCard({ acct, next }) {
  const { status, me, syncedAt, error } = acct;
  if (!me) return (
    <section className="pf-card pf-hero" aria-labelledby="pf-h">
      <div className="pf-hero-text">
        <h1 id="pf-h">Your profile</h1>
        <p>{status === 'unknown' || status === 'syncing' ? 'Checking your account…' : 'You are not signed in. Your progress is saved in this browser only.'}</p>
        <p className="pf-mut">Sign in to keep it in your account: it follows you to other browsers and devices, and survives clearing this one. Anything you did before signing in is kept.</p>
      </div>
      {status !== 'unknown' && status !== 'syncing' && (
        <div className="pf-actions">
          <a className="btn btn-primary" href={signInHref(next)}>Continue with Google</a>
          {import.meta.env.DEV && <a className="btn btn-sm" href={devSignInHref(next)}>Dev sign-in (no Google)</a>}
        </div>
      )}
    </section>
  );
  return (
    <section className="pf-card pf-hero" aria-label="Account">
      <figure className="pf-avatar"><Avatar me={me} size={72} /><figcaption>{me.avatar_url ? 'From your Google account' : 'No Google picture'}</figcaption></figure>
      <div className="pf-hero-text">
        <NameEditor me={me} />
        <p className="pf-mut">{me.email} · signed in with Google</p>
        <dl className="pf-facts">
          <div><dt>Member since</dt><dd>{day(me.created_at)}</dd></div>
          <div><dt>Last sign-in</dt><dd>{day(me.last_login_at)}</dd></div>
          <div><dt>Progress</dt><dd className={status === 'error' ? 'pf-bad' : ''}>
            {status === 'syncing' ? 'Saving…' : status === 'error' ? `Not saved: ${error}` : `Saved to your account${syncedAt ? ' · ' + ago(syncedAt) : ''}`}
          </dd></div>
        </dl>
        <p className="pf-mut pf-small">Changes save to your account when you leave or switch tabs.</p>
      </div>
      <div className="pf-actions">
        <button type="button" className="btn btn-sm" onClick={() => syncNow()} disabled={status === 'syncing'}>Sync now</button>
      </div>
    </section>
  );
}

export default function Profile() {
  usePageMeta(metaFor('/profile'));
  const acct = useAccount(), p = useProgress(), { pathname, search } = useLocation();
  const [read, setRead] = useState(() => new Set());
  useEffect(() => { setRead(readSet()); }, [acct.syncedAt]); // after a sync too: it may have brought posts read elsewhere
  const signinError = new URLSearchParams(search).get('signin');

  const stats = useMemo(() => {
    const lessons = courses.reduce((n, c) => n + c.lessons.length, 0), done = courses.reduce((n, c) => n + c.lessons.filter(l => p.done[l.id]).length, 0);
    const complete = courses.filter(c => c.lessons.length && c.lessons.every(l => p.done[l.id])).length;
    const quiz = Object.values(p.quiz).reduce((n, q) => n + Object.keys(q || {}).length, 0);
    return { lessons, done, complete, tasks: Object.keys(p.tasks).length, quiz };
  }, [p]);
  const got = useMemo(() => earned(p.done, { courses, paths, courseBySlug }), [p.done]); // finished courses and paths: their certificates
  const started = c => c.lessons.some(l => p.done[l.id] || p.step?.[l.id] != null || Object.keys(p.tasks).some(k => k.startsWith(l.id + ':')));

  return (
    <div className="wrap profile-page">
      {signinError && <p className="pf-card pf-error" role="alert">{SIGNIN_ERRORS[signinError] || 'Sign-in did not work.'} {new URLSearchParams(search).get('reason') || ''}</p>}
      <AccountCard acct={acct} next={pathname} />

      <section className="pf-section" aria-labelledby="pf-ov">
        <h2 id="pf-ov">Your progress</h2>
        <ul className="pf-tiles">
          <li><b>{stats.done}</b><span>of {stats.lessons} lessons finished</span></li>
          <li><b>{stats.complete}</b><span>of {courses.length} courses complete</span></li>
          <li><b>{stats.tasks}</b><span>practice tasks done</span></li>
          <li><b>{stats.quiz}</b><span>quiz questions answered</span></li>
          <li><b>{read.size}</b><span>of {posts.length} guides read</span></li>
        </ul>
        {got.length > 0 && (
          <div className="pf-card pf-certs">
            <h3 className="pf-mut">Certificates you earned</h3>
            <ul className="pf-badges">{got.map(s => <li key={s.key}><Link to={s.cert}><span aria-hidden="true">{s.icon || '🎓'}</span>{s.title}{s.kind === 'path' ? ' path' : ''}</Link></li>)}</ul>
          </div>
        )}
        {p.last?.href && (
          <Link className="pf-card pf-continue" to={p.last.href}>
            <span className="pf-mut">Continue where you stopped</span>
            <b>{p.last.title}</b>
            <span className="pf-mut">{p.last.courseTitle}{p.last.n ? ` · lesson ${p.last.n} of ${p.last.total}` : ''}</span>
          </Link>
        )}
      </section>

      {categories.map(cat => {
        const list = courses.filter(c => c.category === cat.id); if (!list.length) return null;
        return (
          <section className="pf-section" key={cat.id} aria-labelledby={'pf-c-' + cat.id}>
            <h2 id={'pf-c-' + cat.id}>{cat.title}</h2>
            <ul className="pf-courses">
              {list.map(c => {
                const done = c.lessons.filter(l => p.done[l.id]).length, pct = c.lessons.length ? Math.round((100 * done) / c.lessons.length) : 0;
                return (
                  <li key={c.slug} className={started(c) ? '' : 'pf-idle'}>
                    <div className="pf-course-main">
                      <Link to={`/academy/${c.slug}`}><b>{c.title}</b></Link>
                      <span className="pf-mut">{done === c.lessons.length && done ? '✓ Complete' : started(c) ? `${done} of ${c.lessons.length} lessons` : 'Not started'}</span>
                    </div>
                    <span className="pf-bar" role="img" aria-label={`${pct}% done`}><i style={{ width: pct + '%' }} /></span>
                    {started(c) ? <Confirm label="Reset" onYes={() => resetCourse(c)} /> : <span />}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {read.size > 0 && (
        <section className="pf-section" aria-labelledby="pf-blog">
          <h2 id="pf-blog">Guides you read</h2>
          <ul className="pf-read">{posts.filter(x => read.has(x.slug)).map(x => <li key={x.slug}><Link to={`/blog/${x.slug}`}>{x.title.replace(/:.*$/, '')}</Link></li>)}</ul>
        </section>
      )}

      <OfflineSection />
      <DataSection acct={acct} />
    </div>
  );
}

function OfflineSection() {
  const o = useOffline(), mb = b => `${Math.max(1, Math.round(b / 1048576))} MB`;
  if (!o.supported) return null;
  const s = o.status, all = s && s.full && s.have === s.total;
  return (
    <section className="pf-section" aria-labelledby="pf-off">
      <h2 id="pf-off">Use it offline</h2>
      <div className="pf-card pf-data">
        <div className="pf-data-row">
          <div>
            <b>{all ? 'Saved for offline' : 'Save the whole site for offline'}</b>
            <p className="pf-mut">
              {all ? `Every course, lesson and playground is in this browser (${mb(s.bytes)}). New versions download only what changed.`
                : `Pages you open keep working without a connection. Save everything (about ${s ? mb(s.bytes) : 'a few dozen MB'}) to use any lesson on a plane. Progress still syncs when you are back online.`}
            </p>
            {o.saving && <p className="pf-mut" role="status">Downloading {o.saving.done} of {o.saving.total} files…</p>}
            {o.saving && <span className="pf-bar" role="img" aria-label={`${o.saving.total ? Math.round((100 * o.saving.done) / o.saving.total) : 0}% downloaded`}><i style={{ width: `${o.saving.total ? (100 * o.saving.done) / o.saving.total : 0}%` }} /></span>}
            {!o.saving && s && s.full && !all && <p className="pf-mut">{s.have} of {s.total} files saved.</p>}
            {o.error && <p className="pf-mut" role="alert">{o.error}</p>}
          </div>
          {all ? <Confirm label="Remove offline copy" yes="Yes, remove it" onYes={o.remove} /> : <button type="button" className="btn btn-sm" disabled={!s || !!o.saving} onClick={o.save}>{s && s.full ? 'Finish saving' : 'Save for offline'}</button>}
        </div>
      </div>
    </section>
  );
}

function DataSection({ acct }) {
  const { me } = acct;
  const [clearOnOut, setClearOnOut] = useState(false), [confirm, setConfirm] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'tinkerlab-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const run = async fn => { setBusy(true); setErr(''); try { await fn(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <section className="pf-section" aria-labelledby="pf-data">
      <h2 id="pf-data">Your data</h2>
      <div className="pf-card pf-data">
        <div className="pf-data-row">
          <div><b>Download your data</b><p className="pf-mut">Your account details and every bit of progress, as one JSON file.</p></div>
          <button type="button" className="btn btn-sm" onClick={download}>Download</button>
        </div>
        <div className="pf-data-row">
          <div><b>Reset all progress</b><p className="pf-mut">Every course starts over{me ? ', here and in your account' : ' in this browser'}. Guides stay marked as read.</p></div>
          <Confirm label="Reset everything" onYes={resetAcademy} />
        </div>
        {me && (
          <div className="pf-data-row">
            <div>
              <b>Sign out</b>
              <p className="pf-mut">Your progress stays in your account.</p>
              <label className="pf-check"><input type="checkbox" checked={clearOnOut} onChange={e => setClearOnOut(e.target.checked)} /> Also remove it from this browser (a shared computer)</label>
            </div>
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => run(() => signOut({ clear: clearOnOut }))}>Sign out</button>
          </div>
        )}
        {me && (
          <div className="pf-data-row pf-danger-zone">
            <div>
              <b>Delete your account</b>
              <p className="pf-mut">Removes your account and the progress saved in it, for good. This browser&apos;s copy is removed too. Type <b>{me.email}</b> to confirm.</p>
              <input className="pf-input" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder={me.email} aria-label="Type your email to confirm" autoComplete="off" />
            </div>
            <button type="button" className="btn btn-sm pf-danger" disabled={busy || confirm.trim().toLowerCase() !== me.email.toLowerCase()} onClick={() => run(() => deleteAccount(confirm))}>Delete account</button>
          </div>
        )}
        {err && <p className="pf-error" role="alert">{err}</p>}
      </div>
      <details className="pf-details">
        <summary>What is saved, and where</summary>
        <p>In this browser&apos;s local storage:</p>
        <ul>
          <li><code>kd.academy.v1</code>: lessons finished, quiz answers, practice ticks, where you stopped. <code>ls:…</code>: the AI &amp; ML courses&apos; XP, active days and reviews.</li>
          <li><code>kubedojo:read</code>, <code>kubedojo:last</code>: guides you read. <code>gothik-name</code>, <code>gothik-stats-v1</code>: your Go playground name and counters.</li>
          <li><code>kd.academy.sim.v1.…</code>, <code>kd.dojo.…</code>, <code>k8s-playground:…</code>: the playgrounds&apos; simulated worlds and terminals. Reset in each playground clears them.</li>
        </ul>
        <p>When you are signed in, the first two lines are also kept in your account, so they follow you. The playgrounds&apos; worlds stay in this browser: they are large, and Reset rebuilds them. See <Link to="/privacy">Privacy</Link>.</p>
      </details>
    </section>
  );
}
