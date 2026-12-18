import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { postSchema, type PostProps, type StoryProps, storySchema } from './feed';

export function usePusherDelta(onPost: (post: PostProps) => void, onStory: (story: StoryProps) => void,
  enabled: boolean) {
  useEffect(() => {
    const { VITE_PUSHER_KEY: key, VITE_PUSHER_CLUSTER: cluster } = import.meta.env;
    if (!enabled || !key || !cluster) return;
    const pusher = new Pusher(key, { cluster, forceTLS: true });
    const channel = pusher.subscribe('evidence-feed');
    function receivePost(payload: unknown) {
      const result = postSchema.safeParse(payload);
      if (result.success) onPost(result.data);
    }
    channel.bind('post-created', receivePost);
    channel.bind('post-updated', receivePost);
    channel.bind('story-created', (payload: unknown) => {
      const result = storySchema.safeParse(payload);
      if (result.success) onStory(result.data);
    });
    return () => {
      channel.unbind_all();
      pusher.unsubscribe('evidence-feed');
      pusher.disconnect();
    };
  }, [enabled, onPost, onStory]);
}
