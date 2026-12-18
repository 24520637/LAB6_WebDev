import { expect, it } from 'vitest';
import { mergePost, mergeSnapshot, sampleFeed } from './feed';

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
