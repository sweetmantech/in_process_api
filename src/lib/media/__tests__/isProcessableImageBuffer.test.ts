import { describe, it, expect } from 'vitest';
import isProcessableImageBuffer from '@/lib/media/isProcessableImageBuffer';

describe('isProcessableImageBuffer', () => {
  it('accepts JPEG magic', () => {
    expect(isProcessableImageBuffer(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
  });

  it('accepts PNG magic', () => {
    expect(
      isProcessableImageBuffer(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      )
    ).toBe(true);
  });

  it('accepts GIF magic', () => {
    expect(isProcessableImageBuffer(Buffer.from('GIF89a......'))).toBe(true);
  });

  it('accepts WebP magic', () => {
    const webp = Buffer.alloc(12);
    webp.write('RIFF', 0);
    webp.write('WEBP', 8);
    expect(isProcessableImageBuffer(webp)).toBe(true);
  });

  it('rejects HTML and JSON bodies', () => {
    expect(isProcessableImageBuffer(Buffer.from('<!DOCTYPE html>'))).toBe(false);
    expect(isProcessableImageBuffer(Buffer.from('{"name":"x"}'))).toBe(false);
  });
});
