import { createHash, createHmac } from 'node:crypto';
import type { PostProps, StoryProps } from '../src/feed';

export interface RealtimePublisher {
  publishPostCreated(post: PostProps): Promise<void>;
  publishPostUpdated(post: PostProps): Promise<void>;
  publishStoryCreated(story: StoryProps): Promise<void>;
}

export interface PusherConfig {
  appId: string;
  key: string;
  secret: string;
  cluster: string;
}

export const noopRealtime: RealtimePublisher = {
  async publishPostCreated() {},
  async publishPostUpdated() {},
  async publishStoryCreated() {},
};

export function createPusherRealtime(
  config: PusherConfig,
  fetchImpl: typeof fetch = fetch,
  nowSeconds: () => number = () => Math.floor(Date.now() / 1000),
): RealtimePublisher {
  const path = '/apps/' + encodeURIComponent(config.appId) + '/events';
  const host = 'https://api-' + config.cluster + '.pusher.com';

  async function trigger(eventName: string, payload: unknown) {
    const body = JSON.stringify({
      name: eventName,
      channel: 'evidence-feed',
      data: JSON.stringify(payload),
    });
    const bodyMd5 = createHash('md5').update(body, 'utf8').digest('hex');
    const query = new URLSearchParams([
      ['auth_key', config.key],
      ['auth_timestamp', String(nowSeconds())],
      ['auth_version', '1.0'],
      ['body_md5', bodyMd5],
    ]).toString();
    const toSign = 'POST\n' + path + '\n' + query;
    const signature = createHmac('sha256', config.secret).update(toSign, 'utf8').digest('hex');
    const url = host + path + '?' + query + '&auth_signature=' + signature;
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      throw new Error('Pusher rejected event delivery with HTTP ' + response.status + '.');
    }
  }

  return {
    publishPostCreated: (post) => trigger('post-created', post),
    publishPostUpdated: (post) => trigger('post-updated', post),
    publishStoryCreated: (story) => trigger('story-created', story),
  };
}
