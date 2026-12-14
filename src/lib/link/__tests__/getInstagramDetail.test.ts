import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/instagram/fetchInstagramPost', () => ({ default: vi.fn() }));

import fetchInstagramPost from '@/lib/instagram/fetchInstagramPost';
import getInstagramDetail from '../getInstagramDetail';

describe('getInstagramDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null for non-instagram urls', async () => {
    await expect(
      getInstagramDetail('https://example.com/p/1')
    ).resolves.toBeNull();
    expect(fetchInstagramPost).not.toHaveBeenCalled();
  });

  it('exposes videoUrl for single Reel posts', async () => {
    vi.mocked(fetchInstagramPost).mockResolvedValue({
      type: 'Video',
      url: 'https://www.instagram.com/reel/xyz/',
      displayUrl: 'https://ig.cdn/poster.jpg',
      videoUrl: 'https://ig.cdn/reel.mp4',
      caption: 'hello',
      ownerUsername: 'artist',
    });

    const detail = await getInstagramDetail(
      'https://www.instagram.com/reel/xyz/'
    );

    expect(detail).toMatchObject({
      siteName: 'instagram',
      images: ['https://ig.cdn/poster.jpg'],
      videoUrl: 'https://ig.cdn/reel.mp4',
      title: '@artist on Instagram',
      description: 'hello',
    });
  });

  it('returns null when the actor returns no media', async () => {
    vi.mocked(fetchInstagramPost).mockResolvedValue({
      type: 'Image',
      caption: 'empty',
    });

    await expect(
      getInstagramDetail('https://www.instagram.com/p/empty/')
    ).resolves.toBeNull();
  });
});
