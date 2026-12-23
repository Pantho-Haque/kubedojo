// The page side of offline use (the worker is src/sw/sw.js, built into dist/sw.js). Only the hosted production build registers
// it: `vite dev` has no sw.js, and the one-file build runs from file://.
import { useEffect, useState } from 'react';

export const offlineSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD && import.meta.env.VITE_ROUTER !== 'hash';

export function registerOffline() {
  if (!offlineSupported()) return;
  const go = () => navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js', { scope: import.meta.env.BASE_URL }).catch(() => { /* blocked (private mode, policy): the site works online as before */ });
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}

const send = async type => { const r = await navigator.serviceWorker.ready; r.active?.postMessage({ type }); };

/** The offline copy: { supported, status: { full, have, total, bytes } | null, saving: { done, total } | null, error, save(), remove() } */
export function useOffline() {
  // false on the server and during hydration (the profile page is prerendered), then the real answer
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState(null), [saving, setSaving] = useState(null), [error, setError] = useState('');
  useEffect(() => { setSupported(offlineSupported()); }, []);
  useEffect(() => {
    if (!supported) return undefined;
    const on = e => {
      const m = e.data || {};
      if (m.type === 'kd-offline-status') setStatus(m);
      if (m.type === 'kd-offline-progress') setSaving({ done: m.done, total: m.total });
      if (m.type === 'kd-offline-done') { setSaving(null); setError(m.failed ? `${m.failed} files could not be downloaded. Check the connection and press Save again: it continues where it stopped.` : ''); send('kd-offline-status'); }
      if (m.type === 'kd-offline-removed') send('kd-offline-status');
    };
    navigator.serviceWorker.addEventListener('message', on);
    send('kd-offline-status');
    return () => navigator.serviceWorker.removeEventListener('message', on);
  }, [supported]);
  return {
    supported, status, saving, error,
    save: () => { setError(''); setSaving({ done: 0, total: status?.total || 0 }); send('kd-offline-save'); },
    remove: () => send('kd-offline-remove'),
  };
}
