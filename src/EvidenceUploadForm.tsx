import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { hasApi, submitEvidence } from './api';
import type { PostProps } from './feed';
import { ImageUpload } from './ImageUpload';

export function EvidenceUploadForm({ user, onPost }: { user: User | null; onPost: (post: PostProps) => void }) {
  const id = useId();
  const request = useRef<AbortController | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const enabled = Boolean(user && hasApi);

  useEffect(() => () => request.current?.abort(), [user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !hasApi || request.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('image');
    const caption = String(data.get('caption') ?? '').trim();
    if (!(file instanceof File) || !caption || caption.length > 500) {
      setStatus('Choose an image and enter a description up to 500 characters.');
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setStatus('Preparing upload...');
    try {
      const post = await submitEvidence(file, caption, () => user.getIdToken(), controller.signal, (percent) => {
        setProgress(percent);
        if (percent === 0) setStatus('Uploading evidence...');
        if (percent === null) setStatus('Publishing evidence...');
      });
      if (controller.signal.aborted) return;
      onPost(post);
      form.reset();
      setStatus('Evidence published.');
    } catch (error) {
      if (controller.signal.aborted) setStatus('Upload stopped. Check the feed before retrying.');
      else setStatus(error instanceof Error ? error.message : 'The upload did not complete.');
    } finally {
      request.current = null;
      setBusy(false);
      setProgress(null);
    }
  }

  return <section className="composer panel" aria-labelledby={id + '-heading'}>
    <h2 id={id + '-heading'}>Submit evidence</h2>
    <p className="muted">{enabled ? 'Include a round number or timestamp when possible.'
      : hasApi ? 'Sign in to submit an image.' : 'Uploading requires a configured evidence service.'}</p>
    <form onSubmit={submit}>
      <fieldset disabled={!enabled || busy}>
        <label htmlFor={id + '-caption'}>Description</label>
        <textarea id={id + '-caption'} name="caption" maxLength={500} rows={3} required />
        <ImageUpload busy={busy} progress={progress} />
        <button type="submit" className="primary">Publish evidence</button>
      </fieldset>
      {busy && <button type="button" onClick={() => request.current?.abort()}>Cancel upload</button>}
      <p role="status">{status}</p>
    </form>
  </section>;
}
