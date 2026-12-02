import { Link } from 'react-router-dom';
import { store, useStore } from './store.js';
import Icon from './Icon.jsx';
import { useBack } from './Header.jsx';

// Below ~900 px the three panes do not fit side by side: show one at a time, switched from a bottom bar.
export default function MobileNav() {
  useStore(); const back = useBack();
  const tabs = [['guide', 'Guide', 'book'], ['term', 'Terminal', 'terminal'], ['viz', 'Cluster', 'cluster']];
  return (
    <nav id="mobilenav" aria-label="Panes">
      {tabs.map(([id, label, icon]) => <button key={id} type="button" className={store.mobilePane === id ? 'on' : ''} aria-current={store.mobilePane === id ? 'page' : undefined} onClick={() => store.setPane(id)}><Icon name={icon} size={20} /><span>{label}</span></button>)}
      <Link className="mn-academy" to={back}><Icon name="book" size={20} /><span>Back</span></Link>
    </nav>
  );
}
