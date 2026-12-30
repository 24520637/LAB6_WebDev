import { useRef, useState } from 'react';
import type { FeedPostProps, PostProps, StoryProps } from './feed';

const times = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
const dates = new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'medium' });

export function StoriesStrip({ stories }: { stories: StoryProps[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const trackRef = useRef<HTMLOListElement | null>(null);
  const currentIndex = selectedId ? stories.findIndex((story) => story._id === selectedId) : 0;
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;
  const activeStory = stories[activeIndex];

  function selectIndex(index: number) {
    const target = stories[index];
    if (!target) return;
    setSelectedId(target._id);
    const node = trackRef.current?.children.item(index);
    if (node instanceof HTMLElement && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }

  return <section className="timeline panel" aria-labelledby="stories-heading" aria-roledescription="carousel">
    <div className="timeline-header">
      <h2 id="stories-heading">Stories</h2>
      {stories.length > 1 && <div className="carousel-controls">
        <button type="button" disabled={activeIndex <= 0}
          onClick={() => selectIndex(activeIndex - 1)}>Previous story</button>
        <button type="button" disabled={activeIndex >= stories.length - 1}
          onClick={() => selectIndex(activeIndex + 1)}>Next story</button>
      </div>}
    </div>
    {stories.length ? <>
      <ol ref={trackRef} className="stories-track">{stories.map((story, index) => {
        const isSelected = index === activeIndex;
        return <li key={story._id}>
          <button type="button" className="story-card" aria-pressed={isSelected}
            onClick={() => selectIndex(index)}>
            <time dateTime={story.createdAt}>{times.format(new Date(story.createdAt))}</time>
            <span className="story-title">{story.title}</span>
          </button>
        </li>;
      })}</ol>
      <p role="status" className="story-status">
        {selectedId && activeStory
          ? `Incident ${activeIndex + 1} of ${stories.length}: ${activeStory.title}`
          : ''}
      </p>
    </> : <p className="muted">No incident updates yet.</p>}
  </section>;
}

function PostCard({ post, canVerify, onVerify }: {
  post: FeedPostProps;
  canVerify: boolean;
  onVerify: (post: PostProps) => Promise<void>;
}) {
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

  return <article id={'post-' + post._id} className={isOptimistic ? 'post panel optimistic' : 'post panel'}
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
      ? <img src={post.imageUrl} alt={'Pending evidence submitted by ' + post.author + ': ' + post.caption} />
      : <a href={post.imageUrl}><img src={post.imageUrl} loading="lazy" referrerPolicy="no-referrer"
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

export function PostStream({ posts, loading, error, canVerify, onVerify }: {
  posts: FeedPostProps[];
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
