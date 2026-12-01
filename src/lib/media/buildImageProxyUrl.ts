import { API_ORIGINAL_URL } from '@/lib/consts';

/** Email-safe moment image URL: stable 200 JPEG via /api/media/image (no gateway 302). */
export default function buildImageProxyUrl(imageUrl: string): string {
  const params = new URLSearchParams({
    url: imageUrl,
    w: '800',
    q: '75',
    f: 'jpeg',
  });
  return `${API_ORIGINAL_URL}/api/media/image?${params.toString()}`;
}
