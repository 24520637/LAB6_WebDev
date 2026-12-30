import { z } from 'zod';

export const postSchema = z.object({
  _id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  author: z.string().min(1).max(80),
  caption: z.string().min(1).max(500),
  createdAt: z.iso.datetime({ offset: true }),
  verified: z.boolean(),
  imageUrl: z.url({ protocol: /^https$/ }).optional(),
});

export const storySchema = z.object({
  _id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.iso.datetime({ offset: true }),
});

export type PostProps = z.infer<typeof postSchema>;
export type StoryProps = z.infer<typeof storySchema>;
export type FeedPostProps = PostProps & {
  optimistic?: boolean;
  uploadProgress?: number | null;
};
export interface OptimisticDraft {
  id: string;
  author: string;
  caption: string;
  previewUrl?: string;
}
export const snapshotSchema = z.object({ posts: z.array(postSchema), stories: z.array(storySchema) });

export function mergePost(posts: FeedPostProps[], post: PostProps): FeedPostProps[] {
  return posts.some((item) => item._id === post._id)
    ? posts.map((item) => item._id === post._id ? post : item)
    : [post, ...posts];
}

export function mergeSnapshot(current: FeedPostProps[], snapshot: PostProps[]): FeedPostProps[] {
  const posts = new Map(current.map((post) => [post._id, post]));
  for (const post of snapshot) {
    if (!posts.has(post._id)) posts.set(post._id, post);
  }
  return [...posts.values()];
}

export function beginOptimisticPost(posts: FeedPostProps[], draft: OptimisticDraft): FeedPostProps[] {
  const pending: FeedPostProps = {
    _id: draft.id,
    author: draft.author,
    caption: draft.caption,
    createdAt: new Date().toISOString(),
    verified: false,
    imageUrl: draft.previewUrl,
    optimistic: true,
    uploadProgress: 0,
  };
  return [pending, ...posts.filter((item) => item._id !== draft.id)];
}

export function updateOptimisticProgress(
  posts: FeedPostProps[],
  optimisticId: string,
  uploadProgress: number | null,
): FeedPostProps[] {
  return posts.map((item) => item._id === optimisticId ? { ...item, uploadProgress } : item);
}

export function settleOptimisticPost(
  posts: FeedPostProps[],
  optimisticId: string,
  confirmed: PostProps,
): FeedPostProps[] {
  const withoutOptimistic = posts.filter((item) => item._id !== optimisticId);
  return mergePost(withoutOptimistic, confirmed);
}

export function rollbackOptimisticPost(posts: FeedPostProps[], optimisticId: string): FeedPostProps[] {
  return posts.filter((item) => item._id !== optimisticId);
}

export const sampleFeed: z.infer<typeof snapshotSchema> = {
  stories: [
    { _id: 's3', title: 'Review queued', createdAt: '2026-12-18T08:30:00Z' },
    { _id: 's2', title: 'Clips requested', createdAt: '2026-12-18T08:15:00Z' },
    { _id: 's1', title: 'Case opened', createdAt: '2026-12-18T08:00:00Z' },
  ],
  posts: [
    { _id: 'sample-2', author: 'Community Desk', createdAt: '2026-12-18T08:30:00Z',
      caption: 'Have a recording to submit? Include the round number and a timestamp so moderators can review the original context.',
      verified: false },
    { _id: 'sample-1', author: 'Moderation Desk', createdAt: '2026-12-18T08:00:00Z',
      caption: 'This sample record shows how match reports and source material will appear in the incident feed.',
      verified: true },
  ],
};
