// The header's way to your profile: your picture once signed in, "Sign in" otherwise. Both open /profile.
import { Link } from 'react-router-dom';
import { displayName, useAccount } from './sync.js';

export function Avatar({ me, size = 32 }) {
  const name = displayName(me);
  return me?.avatar_url
    ? <img className="avatar" src={me.avatar_url} alt="" width={size} height={size} referrerPolicy="no-referrer" />
    : <span className="avatar avatar-letter" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">{(name[0] || '?').toUpperCase()}</span>;
}

export default function AccountButton() {
  const { status, me } = useAccount();
  if (me) return <Link to="/profile" className="account-btn" aria-label={`Your profile (${displayName(me)})`} title="Your profile"><Avatar me={me} size={30} /></Link>;
  if (status === 'out') return <Link to="/profile" className="btn btn-sm account-signin">Sign in</Link>;
  return ( // still checking: a neutral icon, so a signed-in page does not flash "Sign in"
    <Link to="/profile" className="icon-btn account-btn" aria-label="Your profile" title="Your profile">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
    </Link>
  );
}
