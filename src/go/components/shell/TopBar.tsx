import { Link, useLocation } from 'react-router-dom';
import { Crumbs } from '../../../components/TopBar.jsx';
import { TinkerMark } from '../../../components/Logo.jsx';
import { Icon } from '../Icon';
import { openPalette, openSettings } from '../../lib/shell';
import { setSetting, useSettings, useT } from '../../lib/settings';
import { useHydrated } from '../../lib/store';

export function TopBar() {
  const path = useLocation().pathname, t = useT(); // the full path: the breadcrumb names /go pages from it
  useSettings(); // re-render when the theme changes
  const dark = useHydrated() ? document.documentElement.dataset.theme !== 'light' : true;
  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Tinkerlab home"><TinkerMark size={22} /><span className="word">Tinkerlab</span></Link>
      <Crumbs path={path} />
      <div className="top-actions">
        <button className="cmdk" type="button" aria-haspopup="dialog" title="Command palette (⌘K / Ctrl+K)" onClick={() => openPalette()}>
          <Icon name="search" /><span>{t('Search lessons, run commands…')}</span><kbd>⌘K</kbd>
        </button>
        <button className="icon-btn" id="theme-toggle" type="button" aria-label={t(dark ? 'Switch to light theme' : 'Switch to dark theme')} title="Toggle theme"
          onClick={() => setSetting('theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')}>
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
        <button className="icon-btn" type="button" aria-label={t('Settings')} title="Settings" onClick={openSettings}><Icon name="settings" /></button>
      </div>
    </header>
  );
}
