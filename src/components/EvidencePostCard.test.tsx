// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { EvidencePostCard } from './EvidencePostCard';

afterEach(() => cleanup());

it('renders lazy-loaded evidence media and accessible aria-pressed buttons', async () => {
  const onVerify = vi.fn(async () => {});
  render(<EvidencePostCard
    post={{
      _id: 'card-1',
      author: 'Moderation Desk',
      caption: 'Round 5 frame capture',
      createdAt: '2026-12-31T02:00:00Z',
      verified: false,
      imageUrl: 'https://cdn.example.test/posts/card-1.webp',
    }}
    canVerify={true}
    onVerify={onVerify}
  />);

  const img = screen.getByRole('img');
  expect(img.getAttribute('loading')).toBe('lazy');
  expect(img.getAttribute('src')).toBe('https://cdn.example.test/posts/card-1.webp');

  const likeBtn = screen.getByRole('button', { name: 'Like post by Moderation Desk' });
  expect(likeBtn.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(likeBtn);
  expect(screen.getByRole('button', { name: 'Liked post by Moderation Desk' }).getAttribute('aria-pressed')).toBe('true');

  const verifyBtn = screen.getByRole('button', { name: 'Verify post by Moderation Desk' });
  expect(verifyBtn.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(verifyBtn);
  expect(onVerify).toHaveBeenCalledOnce();
});
