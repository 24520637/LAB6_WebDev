import { useRef, useState } from 'react';
import { EvidencePostCard } from './components/EvidencePostCard';
import type { FeedPostProps, PostProps, StoryProps } from './feed';

const times = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });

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
    {posts.map((post) => <EvidencePostCard key={post._id} post={post} canVerify={canVerify} onVerify={onVerify} />)}
  </section>;
}
