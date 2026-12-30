import { useState } from 'react';
import type { FeedPostProps, PostProps } from '../feed';

const times = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'medium' });

export interface EvidencePostCardProps {
  post: FeedPostProps;
  canVerify: boolean;
  onVerify: (post: PostProps) => Promise<void>;
}

export function EvidencePostCard({ post, canVerify, onVerify }: EvidencePostCardProps) {
  const [liked, setLiked] = useState(false);
  const [shared, setShared] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');
  const likeLabel = liked ? 'Liked' : 'Like';
  const verifyLabel = post.verified ? 'Verified' : 'Verify';
  const isOptimistic = Boolean(post.optimistic);
  const badgeText = isOptimistic
    ? (post.uploadProgress !== null && post.uploadProgress !== undefined
      ? `Uploading ${post.uploadProgress}%`
      : 'Publishing...')
    : (post.verified ? 'Moderator verified' : 'Pending review');

  async function share() {
    try {
      const link = new URL(window.location.href);
      link.hash = 'post-' + post._id;
      await navigator.clipboard.writeText(link.href);
      setShared(true);
      setStatus('Post link copied.');
    } catch {
      setStatus('Could not copy the link. Open the post permalink to copy its address.');
    }
  }

  async function verify() {
    setPending(true);
    setStatus('');
    try {
      await onVerify(post);
      setStatus(post.verified ? 'Verification removed.' : 'Verification saved.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Verification failed.');
    } finally {
      setPending(false);
    }
  }

  return <article id={'post-' + post._id} className={isOptimistic ? 'post evidence-card panel optimistic' : 'post evidence-card panel'}
    aria-busy={isOptimistic || undefined} data-optimistic={isOptimistic ? 'true' : undefined}>
    <header className="post-meta">
      <div>
        <h3>{post.author}</h3>
        <a href={'#post-' + post._id}>
          <time dateTime={post.createdAt}>{dates.format(new Date(post.createdAt))} · {times.format(new Date(post.createdAt))}</time>
        </a>
      </div>
      <span className={post.verified ? 'badge verified' : isOptimistic ? 'badge uploading' : 'badge'}>{badgeText}</span>
    </header>
    <p>{post.caption}</p>
    {post.imageUrl && (isOptimistic
      ? <img src={post.imageUrl} className="media-preview" alt={'Pending evidence submitted by ' + post.author + ': ' + post.caption} />
      : <a href={post.imageUrl}><img src={post.imageUrl} loading="lazy" referrerPolicy="no-referrer" className="media-preview"
        alt={'Evidence submitted by ' + post.author + ': ' + post.caption} /></a>)}
    <div className="actions">
      <button type="button" aria-pressed={liked} disabled={isOptimistic}
        aria-label={likeLabel + ' post by ' + post.author}
        onClick={() => setLiked(!liked)}>{likeLabel}</button>
      <button type="button" aria-pressed={post.verified} disabled={isOptimistic || !canVerify || pending}
        aria-label={verifyLabel + ' post by ' + post.author}
        onClick={() => void verify()}>{verifyLabel}</button>
      <button type="button" aria-pressed={shared} disabled={isOptimistic}
        aria-label={'Share post by ' + post.author + (shared ? ' again' : '')}
        onClick={() => void share()}>Share</button>
    </div>
    <p role="status">{status}</p>
  </article>;
}
