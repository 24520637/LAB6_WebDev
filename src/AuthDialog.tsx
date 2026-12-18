import { useId, useRef, useState, type FormEvent } from 'react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { credentialsSchema, registrationSchema, auth } from './auth';

export function AuthDialog({ signedIn }: { signedIn: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [registration, setRegistration] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const id = useId();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || pending) return;
    const form = event.currentTarget;
    const input = Object.fromEntries(new FormData(form));
    const parsed = credentialsSchema.safeParse(input);
    const profile = registration ? registrationSchema.safeParse(input) : null;
    if (!parsed.success || profile?.success === false) {
      setError(parsed.error?.issues[0]?.message ?? profile?.error?.issues[0]?.message ?? 'Check your details.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const { email, password } = parsed.data;
      if (profile?.success) {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        try {
          await updateProfile(user, { displayName: profile.data.displayName });
        } catch {
          setError('Your account was created, but your display name could not be saved.');
          return;
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      dialog.current?.close();
    } catch {
      setError(registration ? 'Could not create your account. Review your details and try again.'
        : 'Could not sign in. Check your credentials and try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    {!signedIn && <button type="button" disabled={!auth} onClick={() => dialog.current?.showModal()}>Sign in</button>}
    <dialog ref={dialog} aria-labelledby={id + '-title'}
      onCancel={(event) => { if (pending) event.preventDefault(); }}
      onClose={() => { setError(''); setRegistration(false); }}>
      <form onSubmit={submit} noValidate>
        <h2 id={id + '-title'}>{registration ? 'Create an account' : 'Sign in'}</h2>
        {registration && <>
          <label htmlFor={id + '-name'}>Display name</label>
          <input id={id + '-name'} name="displayName" autoComplete="nickname" required />
        </>}
        <label htmlFor={id + '-email'}>Email</label>
        <input id={id + '-email'} name="email" type="email" autoComplete="email" required />
        <label htmlFor={id + '-password'}>Password</label>
        <input id={id + '-password'} name="password" type="password"
          autoComplete={registration ? 'new-password' : 'current-password'} required />
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={pending}>{registration ? 'Register' : 'Sign in'}</button>
          <button type="button" disabled={pending} onClick={() => { setRegistration(!registration); setError(''); }}>
            {registration ? 'Use existing account' : 'Create account'}
          </button>
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button>
        </div>
      </form>
    </dialog>
  </>;
}
