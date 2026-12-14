import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/link/getInstagramDetail', () => ({ default: vi.fn() }));
vi.mock('@/lib/getBlob', () => ({ default: vi.fn() }));
vi.mock('@/lib/supabase/storage/uploadFileToSupabase', () => ({
  default: vi.fn(),
}));
vi.mock('@/lib/supabase/storage/uploadJsonToSupabase', () => ({
  default: vi.fn(),
}));
vi.mock('../uploadCarouselSlide', () => ({ default: vi.fn() }));

import getInstagramDetail from '@/lib/link/getInstagramDetail';
import getBlob from '@/lib/getBlob';
import uploadFileToSupabase from '@/lib/supabase/storage/uploadFileToSupabase';
import uploadJsonToSupabase from '@/lib/supabase/storage/uploadJsonToSupabase';
import { INSTAGRAM_CAROUSEL_MIME } from '@/types/carousel';
import uploadCarouselSlide from '../uploadCarouselSlide';
import uploadInstagramDetails from '../uploadInstagramDetails';

const POST_URL = 'https://www.instagram.com/p/abc123/';

describe('uploadInstagramDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when preview is missing', async () => {
    vi.mocked(getInstagramDetail).mockResolvedValue(null);
    await expect(uploadInstagramDetails(POST_URL)).resolves.toBeNull();
  });

  it('rehosts a single image post', async () => {
    vi.mocked(getInstagramDetail).mockResolvedValue({
      siteName: 'instagram',
      title: '@artist on Instagram',
      description: 'caption',
      url: POST_URL,
      images: ['https://ig.cdn/photo.jpg'],
      favicons: [],
    });
    vi.mocked(getBlob).mockResolvedValue({
      blob: new Blob(['img'], { type: 'image/jpeg' }),
      type: 'image/jpeg',
    });
    vi.mocked(uploadFileToSupabase).mockResolvedValue(
      'https://supabase/photo'
    );

    const result = await uploadInstagramDetails(POST_URL);

    expect(result).toEqual({
      image: 'https://supabase/photo',
      mime: 'image/jpeg',
      uri: 'https://supabase/photo',
      title: '@artist on Instagram',
      description: 'caption',
      externalUrl: POST_URL,
    });
  });

  it('prefers videoUrl for a single Reel and keeps the poster as image', async () => {
    vi.mocked(getInstagramDetail).mockResolvedValue({
      siteName: 'instagram',
      title: '@artist on Instagram',
      description: 'reel',
      url: POST_URL,
      images: ['https://ig.cdn/poster.jpg'],
      favicons: [],
      videoUrl: 'https://ig.cdn/reel.mp4',
    });
    vi.mocked(getBlob)
      .mockResolvedValueOnce({
        blob: new Blob(['poster'], { type: 'image/jpeg' }),
        type: 'image/jpeg',
      })
      .mockResolvedValueOnce({
        blob: new Blob(['video'], { type: 'video/mp4' }),
        type: 'video/mp4',
      });
    vi.mocked(uploadFileToSupabase)
      .mockResolvedValueOnce('https://supabase/poster')
      .mockResolvedValueOnce('https://supabase/video');

    const result = await uploadInstagramDetails(POST_URL);

    expect(result).toEqual({
      image: 'https://supabase/poster',
      mime: 'video/mp4',
      uri: 'https://supabase/video',
      title: '@artist on Instagram',
      description: 'reel',
      externalUrl: POST_URL,
    });
  });

  it('rehosts carousel slides into carousel MIME json', async () => {
    vi.mocked(getInstagramDetail).mockResolvedValue({
      siteName: 'instagram',
      title: '@artist on Instagram',
      description: 'album',
      url: POST_URL,
      images: ['https://ig.cdn/a.jpg', 'https://ig.cdn/b.jpg'],
      favicons: [],
      carouselItems: [
        { displayUrl: 'https://ig.cdn/a.jpg' },
        { displayUrl: 'https://ig.cdn/b.jpg' },
      ],
    });
    vi.mocked(uploadCarouselSlide)
      .mockResolvedValueOnce({
        type: 'image/jpeg',
        url: 'https://supabase/a',
        preview: 'https://supabase/a',
      })
      .mockResolvedValueOnce({
        type: 'image/jpeg',
        url: 'https://supabase/b',
        preview: 'https://supabase/b',
      });
    vi.mocked(uploadJsonToSupabase).mockResolvedValue(
      'https://supabase/carousel.json'
    );

    const result = await uploadInstagramDetails(POST_URL);

    expect(uploadCarouselSlide).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      image: 'https://supabase/a',
      mime: INSTAGRAM_CAROUSEL_MIME,
      uri: 'https://supabase/carousel.json',
      title: '@artist on Instagram',
      description: 'album',
      externalUrl: POST_URL,
    });
  });
});
