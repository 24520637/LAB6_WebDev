import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { AuthDialog } from './AuthDialog';
import { auth } from './auth';
import { useSession } from './useSession';

export function App() {
  const user = useSession();
  const [error, setError] = useState('');

  async function leave() {
    if (!auth) return;
    setError('');
    try {
      await signOut(auth);
    } catch {
      setError('Could not sign out. Try again.');
    }
  }

  return <main className="site">
    <header className="topbar">
      <h1>Evidence Desk</h1>
      <div className="actions">
        <AuthDialog signedIn={Boolean(user)} />
        {user && <button type="button" onClick={() => void leave()}>Sign out</button>}
      </div>
    </header>
    {!auth && <p>Sign-in requires a configured Firebase project.</p>}
    {error && <p role="alert">{error}</p>}
  </main>;
}
