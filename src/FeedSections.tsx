import { useState } from 'react';
import type { PostProps, StoryProps } from './feed';

const times = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'medium' });

export function StoriesStrip({ stories }: { stories: StoryProps[] }) {
  return <section className="timeline panel" aria-labelledby="stories-heading">
    <h2 id="stories-heading">Stories</h2>
    {stories.length ? <ol>{stories.map((story) =>
      <li key={story._id}>
        <time dateTime={story.createdAt}>{times.format(new Date(story.createdAt))}</time>
        <span>{story.title}</span>
      </li>)}</ol> : <p className="muted">No incident updates yet.</p>}
  </section>;
}

function PostCard({ post, canVerify, onVerify }: {
  post: PostProps;
  canVerify: boolean;
  onVerify: (post: PostProps) => Promise<void>;
}) {
  const [liked, setLiked] = useState(false);
  const [shared, setShared] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');
  const likeLabel = liked ? 'Liked' : 'Like';
  const verifyLabel = post.verified ? 'Verified' : 'Verify';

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

  return <article id={'post-' + post._id} className="post panel">
    <header className="post-meta">
      <div>
        <h3>{post.author}</h3>
        <a href={'#post-' + post._id}>
          <time dateTime={post.createdAt}>{dates.format(new Date(post.createdAt))} · {times.format(new Date(post.createdAt))}</time>
        </a>
      </div>
      <span className={post.verified ? 'badge verified' : 'badge'}>{post.verified ? 'Moderator verified' : 'Pending review'}</span>
    </header>
    <p>{post.caption}</p>
    {post.imageUrl && <a href={post.imageUrl}><img src={post.imageUrl} loading="lazy" referrerPolicy="no-referrer"
      alt={'Evidence submitted by ' + post.author + ': ' + post.caption} /></a>}
    <div className="actions">
      <button type="button" aria-pressed={liked} aria-label={likeLabel + ' post by ' + post.author}
        onClick={() => setLiked(!liked)}>{likeLabel}</button>
      <button type="button" aria-pressed={post.verified} disabled={!canVerify || pending}
        aria-label={verifyLabel + ' post by ' + post.author}
        onClick={() => void verify()}>{verifyLabel}</button>
      <button type="button" aria-pressed={shared} aria-label={'Share post by ' + post.author + (shared ? ' again' : '')}
        onClick={() => void share()}>Share</button>
    </div>
    <p role="status">{status}</p>
  </article>;
}

export function PostStream({ posts, loading, error, canVerify, onVerify }: {
  posts: PostProps[];
  loading: boolean;
  error: string;
  canVerify: boolean;
  onVerify: (post: PostProps) => Promise<void>;
}) {
  return <section className="stream" aria-labelledby="feed-heading" aria-busy={loading}>
    <h2 id="feed-heading">Evidence feed</h2>
    {loading && <p role="status">Loading evidence...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !posts.length && <p>No evidence has been posted yet.</p>}
    {posts.map((post) => <PostCard key={post._id} post={post} canVerify={canVerify} onVerify={onVerify} />)}
  </section>;
}
