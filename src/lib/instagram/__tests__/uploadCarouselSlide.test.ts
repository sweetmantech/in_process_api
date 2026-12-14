import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/getBlob', () => ({ default: vi.fn() }));
vi.mock('@/lib/supabase/storage/uploadFileToSupabase', () => ({
  default: vi.fn(),
}));

import getBlob from '@/lib/getBlob';
import uploadFileToSupabase from '@/lib/supabase/storage/uploadFileToSupabase';
import uploadCarouselSlide from '../uploadCarouselSlide';

describe('uploadCarouselSlide', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(uploadFileToSupabase).mockImplementation(async (file) => {
      if (file.name === 'preview') return 'https://cdn.example/preview';
      return 'https://cdn.example/media';
    });
  });

  it('rehosts an image slide with matching preview and url', async () => {
    vi.mocked(getBlob).mockResolvedValue({
      blob: new Blob(['img'], { type: 'image/jpeg' }),
      type: 'image/jpeg',
    });

    const result = await uploadCarouselSlide({
      displayUrl: 'https://ig.cdn/photo.jpg',
    });

    expect(result).toEqual({
      type: 'image/jpeg',
      url: 'https://cdn.example/preview',
      preview: 'https://cdn.example/preview',
    });
    expect(uploadFileToSupabase).toHaveBeenCalledTimes(1);
  });

  it('rehosts video slide with separate media url and poster preview', async () => {
    vi.mocked(getBlob)
      .mockResolvedValueOnce({
        blob: new Blob(['poster'], { type: 'image/jpeg' }),
        type: 'image/jpeg',
      })
      .mockResolvedValueOnce({
        blob: new Blob(['video'], { type: 'video/mp4' }),
        type: 'video/mp4',
      });

    const result = await uploadCarouselSlide({
      displayUrl: 'https://ig.cdn/poster.jpg',
      videoUrl: 'https://ig.cdn/clip.mp4',
    });

    expect(result).toEqual({
      type: 'video/mp4',
      url: 'https://cdn.example/media',
      preview: 'https://cdn.example/preview',
    });
    expect(uploadFileToSupabase).toHaveBeenCalledTimes(2);
  });

  it('throws when displayUrl is missing', async () => {
    await expect(uploadCarouselSlide({})).rejects.toThrow(
      'Carousel slide is missing displayUrl'
    );
  });
});
