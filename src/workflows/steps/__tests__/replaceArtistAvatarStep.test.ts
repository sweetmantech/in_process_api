import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockReplaceArtistAvatarUrl } = vi.hoisted(() => ({
  mockReplaceArtistAvatarUrl: vi.fn(),
}));

vi.mock('@/lib/supabase/in_process_artists/replaceArtistAvatarUrl', () => ({
  default: mockReplaceArtistAvatarUrl,
}));

import replaceArtistAvatarStep from '../replaceArtistAvatarStep';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('replaceArtistAvatarStep', () => {
  it('replaces the avatar only when it still matches the source url', async () => {
    mockReplaceArtistAvatarUrl.mockResolvedValue({ error: null });

    await replaceArtistAvatarStep('artist-1', 'https://old', 'ar://new');

    expect(mockReplaceArtistAvatarUrl).toHaveBeenCalledWith(
      'artist-1',
      'https://old',
      'ar://new'
    );
  });

  it('throws on a Supabase error', async () => {
    mockReplaceArtistAvatarUrl.mockResolvedValue({
      error: new Error('db down'),
    });

    await expect(
      replaceArtistAvatarStep('artist-1', 'https://old', 'ar://new')
    ).rejects.toThrow('db down');
  });
});
