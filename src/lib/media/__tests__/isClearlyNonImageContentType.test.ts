import { describe, it, expect } from 'vitest';
import isClearlyNonImageContentType from '@/lib/media/isClearlyNonImageContentType';

describe('isClearlyNonImageContentType', () => {
  it('rejects html/json/video/audio content types', () => {
    expect(isClearlyNonImageContentType('text/html; charset=utf-8')).toBe(true);
    expect(isClearlyNonImageContentType('application/json')).toBe(true);
    expect(isClearlyNonImageContentType('video/mp4')).toBe(true);
    expect(isClearlyNonImageContentType('audio/mpeg')).toBe(true);
  });

  it('allows image and ambiguous octet-stream', () => {
    expect(isClearlyNonImageContentType('image/jpeg')).toBe(false);
    expect(isClearlyNonImageContentType('image/png; charset=binary')).toBe(false);
    expect(isClearlyNonImageContentType('application/octet-stream')).toBe(false);
    expect(isClearlyNonImageContentType(null)).toBe(false);
  });
});
