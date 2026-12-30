import { useCallback, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { hasApi, loadFeed, setVerification } from './api';
import { auth } from './auth';
import { AuthDialog } from './AuthDialog';
import { EvidenceUploadForm } from './EvidenceUploadForm';
import { PostStream, StoriesStrip } from './FeedSections';
import { ManDanTracker } from './ManDanTracker';
import {
  beginOptimisticPost,
  mergePost,
  mergeSnapshot,
  rollbackOptimisticPost,
  sampleFeed,
  settleOptimisticPost,
  updateOptimisticProgress,
  type FeedPostProps,
  type OptimisticDraft,
  type PostProps,
  type StoryProps,
} from './feed';
import { usePusherDelta } from './usePusherDelta';
import { useSession } from './useSession';

export function App() {
  const user = useSession();
  const [posts, setPosts] = useState<FeedPostProps[]>(hasApi ? [] : sampleFeed.posts);
  const [stories, setStories] = useState(hasApi ? [] : sampleFeed.stories);
  const [loading, setLoading] = useState(hasApi);
  const [error, setError] = useState('');
  const [sessionError, setSessionError] = useState('');
  const [moderator, setModerator] = useState(false);
  const onPost = useCallback((post: PostProps) => setPosts((current) => mergePost(current, post)), []);
  const onOptimisticStart = useCallback(
    (draft: OptimisticDraft) => setPosts((current) => beginOptimisticPost(current, draft)),
    [],
  );
  const onOptimisticProgress = useCallback(
    (optimisticId: string, uploadProgress: number | null) =>
      setPosts((current) => updateOptimisticProgress(current, optimisticId, uploadProgress)),
    [],
  );
  const onOptimisticSettle = useCallback(
    (optimisticId: string, confirmed: PostProps) =>
      setPosts((current) => settleOptimisticPost(current, optimisticId, confirmed)),
    [],
  );
  const onOptimisticRollback = useCallback(
    (optimisticId: string) => setPosts((current) => rollbackOptimisticPost(current, optimisticId)),
    [],
  );
  const onStory = useCallback((story: StoryProps) => setStories((current) => [
    story, ...current.filter((item) => item._id !== story._id),
  ]), []);

  useEffect(() => {
    let active = true;
    if (user) void user.getIdTokenResult().then(({ claims }) => {
      if (active) setModerator(claims.moderator === true);
    }).catch(() => { if (active) setModerator(false); });
    return () => { active = false; setModerator(false); };
  }, [user]);

  usePusherDelta(onPost, onStory, hasApi);
  useEffect(() => {
    if (!hasApi) return;
    const controller = new AbortController();
    void loadFeed(controller.signal).then((snapshot) => {
      if (controller.signal.aborted) return;
      setPosts((current) => mergeSnapshot(current, snapshot.posts));
      setStories((current) => [...new Map([...snapshot.stories, ...current]
        .map((story) => [story._id, story])).values()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)));
    }).catch(() => {
      if (!controller.signal.aborted) setError('Could not load the evidence feed. Refresh to try again.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  async function verify(post: PostProps) {
    if (!user || !moderator || !hasApi) throw new Error('Moderator access is required.');
    const token = await user.getIdToken();
    const verified = await setVerification(post._id, !post.verified, token, AbortSignal.timeout(15_000));
    onPost(verified);
  }

  async function leave() {
    if (!auth) return;
    setSessionError('');
    try { await signOut(auth); } catch { setSessionError('Could not sign out. Try again.'); }
  }

  return <div className="site">
    <a className="skip" href="#content">Skip to content</a>
    <header className="topbar">
      <a className="brand" href="./">Evidence Desk</a>
      <div className="actions">
        <AuthDialog signedIn={Boolean(user)} />
        {user && <button type="button" onClick={() => void leave()}>Sign out</button>}
      </div>
      {sessionError && <p role="alert">{sessionError}</p>}
    </header>
    <main id="content" tabIndex={-1}>
      <header className="case-header">
        <p className="case-tag">#JusticeForHimassTanVuu</p>
        <h1>Himass &amp; TanVuu</h1>
        <p>Community evidence and match incident timeline.</p>
        {!hasApi && <p className="sample-note">Sample feed · Fictional records for this lab</p>}
      </header>
      <StoriesStrip stories={stories} />
      <ManDanTracker />
      <div className="feed-grid">
        <EvidenceUploadForm
          key={user?.uid ?? 'guest'}
          user={user}
          onPost={onPost}
          onOptimisticStart={onOptimisticStart}
          onOptimisticProgress={onOptimisticProgress}
          onOptimisticSettle={onOptimisticSettle}
          onOptimisticRollback={onOptimisticRollback}
        />
        <PostStream posts={posts} loading={loading} error={error} canVerify={Boolean(user && moderator && hasApi)}
          onVerify={verify} />
      </div>
    </main>
  </div>;
}
