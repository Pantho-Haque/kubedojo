// Mounts a Terminal (terminal.js) in React. The Terminal object outlives the view: hide a tab and its scrollback stays.
import { useLayoutEffect, useRef } from 'react';

export default function TerminalView({ term, hidden = false, className = '' }) {
  const ref = useRef(null);
  useLayoutEffect(() => { term.mount(ref.current); return () => term.unmount(); }, [term]);
  useLayoutEffect(() => { if (!hidden) term.shown(); }, [term, hidden]);
  return <div ref={ref} className={'kt-host' + (className ? ' ' + className : '')} hidden={hidden} />;
}
