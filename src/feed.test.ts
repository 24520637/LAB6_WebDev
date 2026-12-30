import { expect, it } from 'vitest';
import {
  beginOptimisticPost,
  mergePost,
  mergeSnapshot,
  rollbackOptimisticPost,
  sampleFeed,
  settleOptimisticPost,
  updateOptimisticProgress,
} from './feed';

const post = sampleFeed.posts[0]!;
const other = sampleFeed.posts[1]!;

it('prepends new post IDs and replaces duplicates in place', () => {
  const updated = { ...post, verified: true };
  const posts = mergePost(mergePost([other], post), updated);
  expect(posts).toEqual([updated, other]);
});

it('preserves a live update if the initial snapshot arrives late', () => {
  const live = { ...post, verified: true };
  expect(mergeSnapshot([live], [post, other])).toEqual([live, other]);
});

it('manages optimistic post lifecycle, Pusher deduplication, and rollback', () => {
  const started = beginOptimisticPost([other], {
    id: 'optimistic-1',
    author: 'Community Desk',
    caption: post.caption,
    previewUrl: 'blob:preview',
  });
  expect(started).toHaveLength(2);
  expect(started[0]).toMatchObject({ _id: 'optimistic-1', optimistic: true, uploadProgress: 0 });

  const progressing = updateOptimisticProgress(started, 'optimistic-1', 64);
  expect(progressing[0]?.uploadProgress).toBe(64);

  // Simulate Pusher delivering the confirmed post before HTTP finalization settles.
  const withRealtime = mergePost(progressing, post);
  expect(withRealtime).toHaveLength(3);
  const settled = settleOptimisticPost(withRealtime, 'optimistic-1', post);
  expect(settled).toEqual([post, other]);

  const rolledBack = rollbackOptimisticPost(progressing, 'optimistic-1');
  expect(rolledBack).toEqual([other]);
});
