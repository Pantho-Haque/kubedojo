// The Explorer simulator's terminal and live diagram, stacked, for a dojo lesson (Terraform, CI/CD, Helm 3, Helm 4).
// Loaded lazily and only in the browser. `onCommand({ line, ok, out })` hears every command; `apiRef.current` gets { setValue, focus, reset }.
import { useEffect, useRef } from 'react';
import { Explorer } from '../engine/explorer.js';
import { simKey } from '../progress.js';

const SUBJECT = { terraform: ['terraform', 'Terraform'], cicd: ['gitops', 'CI/CD'], 'helm-3': ['helm', 'Helm 3'], 'helm-4': ['helm4', 'Helm 4'] };

export default function ExplorerPlayground({ course, onCommand, apiRef }) {
  const host = useRef(null); const onCmd = useRef(onCommand);
  useEffect(() => { onCmd.current = onCommand; }, [onCommand]);
  useEffect(() => {
    const el = host.current; const [subject, name] = SUBJECT[course] || [course, course];
    const api = Explorer(el, subject, { mode: 'dojo', name, storageKey: simKey(course), onCommand: e => onCmd.current?.(e) });
    apiRef.current = { setValue: api.setValue, focus: api.focus, reset: api.reset };
    return () => { api.stop(); apiRef.current = null; el.innerHTML = ''; };
  }, [course, apiRef]);
  return <div className="ac-product dj-ex" ref={host} />;
}
