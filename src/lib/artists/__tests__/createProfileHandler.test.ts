import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/timeline/invalidateTimelineCache', () => ({
  default: vi.fn(),
}));

vi.mock('@/lib/supabase/in_process_artists/upsertArtists', () => ({
  upsertArtists: vi.fn(),
}));

import { upsertArtists } from '@/lib/supabase/in_process_artists/upsertArtists';
import invalidateTimelineCache from '@/lib/timeline/invalidateTimelineCache';
import createProfileHandler from '@/lib/artists/createProfileHandler';

const ARTIST = {
  artistId: '00000000-0000-0000-0000-000000000001',
  primaryWallet: '0x1234567890123456789012345678901234567890' as const,
  wallets: [
    {
      address: '0x1234567890123456789012345678901234567890' as const,
      type: 'privy' as const,
    },
  ],
};

describe('createProfileHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(upsertArtists).mockResolvedValue([{ id: ARTIST.artistId }]);
  });

  it('upserts profile fields for the authenticated artist', async () => {
    const res = await createProfileHandler({
      artist: ARTIST,
      username: 'testartist',
      handle: 'testartist',
      bio: 'hello',
      instagram: '@insta',
      x: '@x',
      telegram: '@tg',
    });

    expect(await res.json()).toEqual({ success: true });
    expect(upsertArtists).toHaveBeenCalledWith({
      id: ARTIST.artistId,
      username: 'testartist',
      handle: 'testartist',
      bio: 'hello',
      instagram: '@insta',
      x: '@x',
      telegram: '@tg',
    });
  });

  it('saves avatar as avatar_url', async () => {
    await createProfileHandler({
      artist: ARTIST,
      username: undefined,
      avatar:
        'https://project.supabase.co/storage/v1/object/public/in_process_files/abc',
    });

    expect(upsertArtists).toHaveBeenCalledWith({
      id: ARTIST.artistId,
      avatar_url:
        'https://project.supabase.co/storage/v1/object/public/in_process_files/abc',
    });
  });

  it('passes null avatar through to clear it', async () => {
    await createProfileHandler({
      artist: ARTIST,
      username: undefined,
      avatar: null,
    });

    expect(upsertArtists).toHaveBeenCalledWith({
      id: ARTIST.artistId,
      avatar_url: null,
    });
  });

  it('passes null username through to upsertArtists', async () => {
    await createProfileHandler({
      artist: ARTIST,
      username: null,
    });

    expect(upsertArtists).toHaveBeenCalledWith({
      id: ARTIST.artistId,
      username: null,
      handle: undefined,
      bio: undefined,
      instagram: undefined,
      x: undefined,
      telegram: undefined,
    });
  });

  it('returns 409 when the handle is already taken', async () => {
    vi.mocked(upsertArtists).mockRejectedValue({
      code: '23505',
      message:
        'duplicate key value violates unique constraint "in_process_artists_handle_key"',
    });

    const res = await createProfileHandler({
      artist: ARTIST,
      username: 'testartist',
      handle: 'taken',
    });

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'handle_taken',
      message: 'Handle is already taken',
    });
    expect(invalidateTimelineCache).not.toHaveBeenCalled();
  });

  it('throws when upsertArtists fails', async () => {
    vi.mocked(upsertArtists).mockRejectedValue(new Error('db error'));

    await expect(
      createProfileHandler({ artist: ARTIST, username: 'testartist' })
    ).rejects.toThrow('db error');
  });
});
