import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { hasApi, submitEvidence, validateFile } from './api';
import type { OptimisticDraft, PostProps } from './feed';
import { ImageUpload } from './ImageUpload';

interface EvidenceUploadFormProps {
  user: User | null;
  onPost: (post: PostProps) => void;
  onOptimisticStart?: (draft: OptimisticDraft) => void;
  onOptimisticProgress?: (id: string, progress: number | null) => void;
  onOptimisticSettle?: (id: string, confirmed: PostProps) => void;
  onOptimisticRollback?: (id: string) => void;
}

export function EvidenceUploadForm({
  user,
  onPost,
  onOptimisticStart,
  onOptimisticProgress,
  onOptimisticSettle,
  onOptimisticRollback,
}: EvidenceUploadFormProps) {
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
    try {
      validateFile(file);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Choose a valid image.');
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    const optimisticId = 'optimistic-' + crypto.randomUUID();
    const previewUrl = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : undefined;
    setBusy(true);
    setStatus('Preparing upload...');
    onOptimisticStart?.({
      id: optimisticId,
      author: user.displayName?.trim().slice(0, 80) || 'Community member',
      caption,
      previewUrl,
    });
    try {
      const post = await submitEvidence(file, caption, () => user.getIdToken(), controller.signal, (percent) => {
        setProgress(percent);
        onOptimisticProgress?.(optimisticId, percent);
        if (percent === 0) setStatus('Uploading evidence...');
        if (percent === null) setStatus('Publishing evidence...');
      });
      if (controller.signal.aborted) {
        onOptimisticRollback?.(optimisticId);
        return;
      }
      if (onOptimisticSettle) onOptimisticSettle(optimisticId, post);
      else onPost(post);
      form.reset();
      setStatus('Evidence published.');
    } catch (error) {
      onOptimisticRollback?.(optimisticId);
      if (controller.signal.aborted) setStatus('Upload stopped. Check the feed before retrying.');
      else setStatus(error instanceof Error ? error.message : 'The upload did not complete.');
    } finally {
      if (previewUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(previewUrl);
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
