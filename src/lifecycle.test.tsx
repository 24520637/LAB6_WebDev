// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { sampleFeed } from './feed';
import { usePusherDelta } from './usePusherDelta';
import { useSession } from './useSession';

const sdk = vi.hoisted(() => ({
  bind: vi.fn(),
  unbind_all: vi.fn(),
  unsubscribe: vi.fn(),
  disconnect: vi.fn(),
  subscribe: vi.fn(),
  onAuthStateChanged: vi.fn(),
  releaseSession: vi.fn(),
}));

vi.mock('./auth', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: sdk.onAuthStateChanged }));
vi.mock('pusher-js', () => ({
  default: class {
    subscribe = sdk.subscribe;
    unsubscribe = sdk.unsubscribe;
    disconnect = sdk.disconnect;
  },
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it('subscribes to auth once across ordinary rerenders and releases the observer', async () => {
  sdk.onAuthStateChanged.mockImplementation((_auth, callback) => {
    callback({ uid: 'viewer' });
    return sdk.releaseSession;
  });
  const hook = renderHook(() => useSession());
  await waitFor(() => expect(hook.result.current?.uid).toBe('viewer'));
  hook.rerender();
  expect(sdk.onAuthStateChanged).toHaveBeenCalledOnce();
  hook.unmount();
  expect(sdk.releaseSession).toHaveBeenCalledOnce();
});

it('handles valid Pusher messages without refetching and tears down the connection', () => {
  vi.stubEnv('VITE_PUSHER_KEY', 'local-test-key');
  vi.stubEnv('VITE_PUSHER_CLUSTER', 'ap1');
  sdk.subscribe.mockReturnValue({ bind: sdk.bind, unbind_all: sdk.unbind_all });
  const onPost = vi.fn();
  const onStory = vi.fn();
  const fetch = vi.spyOn(globalThis, 'fetch');
  try {
    const hook = renderHook(() => usePusherDelta(onPost, onStory, true));
    const callback = sdk.bind.mock.calls.find(([event]) => event === 'post-created')?.[1];
    callback({});
    callback(sampleFeed.posts[0]);
    expect(onPost).toHaveBeenCalledExactlyOnceWith(sampleFeed.posts[0]);
    expect(fetch).not.toHaveBeenCalled();
    hook.rerender();
    expect(sdk.subscribe).toHaveBeenCalledOnce();
    hook.unmount();
    expect(sdk.unbind_all).toHaveBeenCalledOnce();
    expect(sdk.unsubscribe).toHaveBeenCalledExactlyOnceWith('evidence-feed');
    expect(sdk.disconnect).toHaveBeenCalledOnce();
  } finally {
    fetch.mockRestore();
  }
});
