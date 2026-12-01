import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/consts', () => ({
  API_ORIGINAL_URL: 'https://api.inprocess.world',
}));

import buildImageProxyUrl from '../buildImageProxyUrl';

describe('buildImageProxyUrl', () => {
  it('routes ar:// images through the media image proxy as jpeg', () => {
    const url = buildImageProxyUrl(
      'ar://Rte1HLyV1Bt502p9eXROJHY8gRi1SKvdahd4RuQMpHs'
    );

    expect(url).toBe(
      'https://api.inprocess.world/api/media/image?url=ar%3A%2F%2FRte1HLyV1Bt502p9eXROJHY8gRi1SKvdahd4RuQMpHs&w=800&q=75&f=jpeg'
    );
  });

  it('does not use turbo-gateway apex URLs', () => {
    const url = buildImageProxyUrl('ar://abc');
    expect(url).not.toContain('turbo-gateway.com');
  });
});
