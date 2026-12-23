// /academy/<course>/certificate and /academy/paths/<id>/certificate. Yours: locked until every lesson is done, then add your name
// and share it (link, PNG, print/PDF, LinkedIn). With ?n=…&d=… in the URL it is a shared certificate, shown to anyone.
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { usePageMeta } from '../../components/usePageMeta.js';
import NotFound from '../../pages/NotFound.jsx';
import { displayName, useAccount } from '../../account/sync.js';
import { courseBySlug, paths } from '../data.js';
import { useProgress } from '../progress.js';
import { H, W, certificateSVG, cleanDate, cleanName, doneCount, finished, linkedInURL, readCerts, shareURL, subject, today, writeCerts } from './cert.js';
import './cert.css';

function download(blob, file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// a data: URL keeps the canvas untainted (the page's CSP allows data: images)
async function svgToPNG(svg, k = 2) {
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const c = document.createElement('canvas'); c.width = W * k; c.height = H * k;
  const ctx = c.getContext('2d'); ctx.scale(k, k); ctx.drawImage(img, 0, 0, W, H);
  return new Promise(done => c.toBlob(done, 'image/png'));
}
const fileOf = s => 'tinkerlab-certificate-' + s.key.replace(/[^\w-]+/g, '-');

export default function Certificate() {
  const { course, path } = useParams();
  const s = useMemo(() => (path ? subject('path', path, { courseBySlug, paths }) : subject('course', course, { courseBySlug, paths })), [course, path]);
  if (!s) return <NotFound />;
  return <Page key={s.key} s={s} />;
}

function Page({ s }) {
  const q = new URLSearchParams(useLocation().search);
  const shared = q.has('n') ? { name: cleanName(q.get('n')), date: cleanDate(q.get('d')) } : null;
  usePageMeta({ title: `${shared?.name ? shared.name + ' · ' : ''}Certificate · ${s.title} · Tinkerlab Academy`, description: `A certificate of completion for ${s.title}${s.kind === 'path' ? ' (learning path)' : ''} on Tinkerlab Academy.` });
  return (
    <div className="wrap cf-page">
      <h1 className="sr-only">Certificate: {s.title}</h1>
      {shared ? <Shared s={s} name={shared.name} date={shared.date} /> : <Mine s={s} />}
    </div>
  );
}

function Figure({ svg }) {
  return <div className="cf-fig" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Shared({ s, name, date }) {
  if (!name || !date) return (
    <div className="cf-lock">
      <h2>This certificate link is incomplete</h2>
      <p className="cf-mut">It needs a name and a date. Ask the person who sent it for the full link.</p>
      <p className="ac-actions"><Link className="btn btn-primary" to={s.href}>See {s.title}</Link></p>
    </div>
  );
  return (
    <>
      <p className="cf-note noprint" role="note">A certificate shared by <b>{name}</b>. It was made from their own progress in Tinkerlab; Tinkerlab does not check or sign certificates.</p>
      <Figure svg={certificateSVG(s, name, date)} />
      <p className="ac-actions noprint"><Link className="btn btn-primary" to={s.href}>{s.kind === 'path' ? 'Follow this path' : 'Take this course'}: {s.title} →</Link></p>
    </>
  );
}

function Mine({ s }) {
  const { done } = useProgress(); const { me } = useAccount();
  const [saved, setSaved] = useState(() => readCerts());
  const [msg, setMsg] = useState('');
  const complete = finished(s, done);
  const date = saved.issued[s.key] || today();
  // the first time a finished course's certificate is opened, its date is fixed: the link and the PNG keep saying the same day
  useEffect(() => { if (complete && !saved.issued[s.key]) { const next = { ...saved, issued: { ...saved.issued, [s.key]: date } }; writeCerts(next); setSaved(next); } }, [complete, s.key, saved, date]);
  const typed = saved.name ?? cleanName(displayName(me)), name = cleanName(typed);
  if (!complete) {
    const n = doneCount(s, done), rest = s.lessons.filter(l => !done[l.id]);
    const courseOf = l => s.courses.find(c => c.lessons.includes(l));
    return (
      <div className="cf-lock">
        <p className="ac-label"><Link to={s.href}>{s.title}</Link></p>
        <h2>Your certificate unlocks when every lesson is done</h2>
        <div className="ac-progress-line"><span className="ac-bar" aria-hidden="true"><i style={{ width: `${(100 * n) / s.lessons.length}%` }} /></span><span>{n} of {s.lessons.length} lessons done</span></div>
        <p className="cf-mut">Still to go{rest.length > 8 ? ' (the next 8)' : ''}:</p>
        <ul>{rest.slice(0, 8).map(l => { const c = courseOf(l); return <li key={l.id}><Link to={`/academy/${c.slug}/${l.slug}`}>{l.title}</Link>{s.kind === 'path' ? <span className="cf-mut"> · {c.title}</span> : null}</li>; })}</ul>
      </div>
    );
  }
  const svg = certificateSVG(s, name, date), url = shareURL(location.origin, s, name, date);
  const setName = v => { const next = { ...saved, name: v.slice(0, 60) }; writeCerts(next); setSaved(next); };
  const say = t => { setMsg(t); setTimeout(() => setMsg(''), 2500); };
  const copy = async () => { try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch { document.getElementById('cf-link')?.select(); say('Press ⌘C or Ctrl+C to copy the link.'); } };
  const png = async () => { try { const b = await svgToPNG(svg); if (b) download(b, fileOf(s) + '.png'); } catch { say('This browser could not make the image. Use Print and save as PDF.'); } };
  return (
    <>
      <header className="cf-head noprint">
        <p className="ac-label"><Link to={s.href}>{s.title}</Link></p>
        <h2>You finished {s.kind === 'path' ? 'the path' : 'the course'}. Here is your certificate.</h2>
        <p className="cf-mut">Add your name, then share the link, save the image, or print it. The link shows this certificate to anyone who opens it.</p>
      </header>
      <div className="cf-ctl noprint">
        <label className="cf-field">Name on the certificate<input className="pf-input" value={typed} onChange={e => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="Your name" /></label>
        <div className="cf-btns">
          <button type="button" className="btn btn-sm btn-primary" disabled={!name} onClick={copy}>Copy share link</button>
          <button type="button" className="btn btn-sm" disabled={!name} onClick={png}>Download PNG</button>
          <button type="button" className="btn btn-sm" onClick={() => print()}>Print or save as PDF</button>
          {name ? <a className="btn btn-sm" href={linkedInURL(s, url, date)} target="_blank" rel="noopener noreferrer">Add to LinkedIn</a> : null}
        </div>
        {name ? <input id="cf-link" className="pf-input cf-link" readOnly value={url} aria-label="Share link" onFocus={e => e.target.select()} /> : <p className="cf-mut">Type your name to share it.</p>}
        <p className="cf-msg" role="status">{msg}</p>
      </div>
      <Figure svg={svg} />
    </>
  );
}
