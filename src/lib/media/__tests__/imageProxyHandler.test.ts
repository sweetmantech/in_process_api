import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import imageProxyHandler from '@/lib/media/imageProxyHandler';

const toBuffer = vi.fn().mockResolvedValue(Buffer.from('mock-image-data'));

vi.mock('sharp', () => {
  const mockSharp = vi.fn(() => ({
    autoOrient: vi.fn().mockReturnThis(),
    resize: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    avif: vi.fn().mockReturnThis(),
    jpeg: vi.fn().mockReturnThis(),
    png: vi.fn().mockReturnThis(),
    toBuffer,
  }));
  return { default: mockSharp };
});

vi.mock('@sentry/nextjs', () => ({
  captureException: vi.fn(),
}));

vi.mock('@/lib/arweave/fetchUri');
vi.mock('@/lib/media/fetchMediaCache', () => ({
  default: vi.fn().mockResolvedValue(null),
}));
vi.mock('@/lib/media/writeMediaCache', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

import fetchUri from '@/lib/arweave/fetchUri';
import fetchMediaCache from '@/lib/media/fetchMediaCache';
import writeMediaCache from '@/lib/media/writeMediaCache';
import * as Sentry from '@sentry/nextjs';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const pngArrayBuffer = (extraBytes = 100) => {
  const buffer = Buffer.concat([PNG_MAGIC, Buffer.alloc(extraBytes)]);
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
};

const mockOkImageResponse = (contentType = 'image/png') =>
  ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': contentType }),
    arrayBuffer: () => Promise.resolve(pngArrayBuffer()),
  }) as Response;

describe('imageProxyHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toBuffer.mockResolvedValue(Buffer.from('mock-image-data'));
    vi.mocked(fetchMediaCache).mockResolvedValue(null);
  });

  it('should return processed image with default format (webp)', async () => {
    vi.mocked(fetchUri).mockResolvedValue(mockOkImageResponse());

    const result = await imageProxyHandler({
      url: 'https://example.com/image.jpg',
      width: 800,
      height: undefined,
      quality: 80,
      format: 'webp',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/webp');
    expect(result.headers.get('Cache-Control')).toBe(
      'public, max-age=31536000, s-maxage=31536000, immutable'
    );
    expect(writeMediaCache).toHaveBeenCalled();
    await Promise.resolve();
  });

  it('should serve cached bytes when media cache hits', async () => {
    vi.mocked(fetchMediaCache).mockResolvedValue(
      new Response('cached-image-data')
    );

    const result = await imageProxyHandler({
      url: 'https://example.com/image.jpg',
      width: 420,
      height: undefined,
      quality: 75,
      format: 'webp',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/webp');
    expect(result.headers.get('Cache-Control')).toBe(
      'public, max-age=31536000, s-maxage=31536000, immutable'
    );
    expect(await result.text()).toBe('cached-image-data');
    expect(fetchUri).not.toHaveBeenCalled();
    expect(writeMediaCache).not.toHaveBeenCalled();
  });

  it('should return avif format when requested', async () => {
    vi.mocked(fetchUri).mockResolvedValue(mockOkImageResponse());

    const result = await imageProxyHandler({
      url: 'https://example.com/image.jpg',
      width: undefined,
      height: undefined,
      quality: 75,
      format: 'avif',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/avif');
  });

  it('should return jpeg format when requested', async () => {
    vi.mocked(fetchUri).mockResolvedValue(mockOkImageResponse('image/jpeg'));

    const result = await imageProxyHandler({
      url: 'https://example.com/image.jpg',
      width: 400,
      height: 300,
      quality: 90,
      format: 'jpeg',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/jpeg');
  });

  it('should return png format when requested', async () => {
    vi.mocked(fetchUri).mockResolvedValue(mockOkImageResponse());

    const result = await imageProxyHandler({
      url: 'https://example.com/image.png',
      width: undefined,
      height: undefined,
      quality: 80,
      format: 'png',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/png');
  });

  it('should return error when fetch fails with 404', async () => {
    vi.mocked(fetchUri).mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers(),
    } as Response);

    const result = await imageProxyHandler({
      url: 'https://example.com/notfound.jpg',
      width: undefined,
      height: undefined,
      quality: 80,
      format: 'webp',
    });

    expect(result).toBeInstanceOf(NextResponse);
    expect(result.status).toBe(404);
  });

  it('should return error when fetch fails with 500', async () => {
    vi.mocked(fetchUri).mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers(),
    } as Response);

    const result = await imageProxyHandler({
      url: 'https://example.com/error.jpg',
      width: undefined,
      height: undefined,
      quality: 80,
      format: 'webp',
    });

    expect(result).toBeInstanceOf(NextResponse);
    expect(result.status).toBe(500);
  });

  it('should return 415 for HTML bodies without writing cache', async () => {
    const html = Buffer.from('<!DOCTYPE html><html></html>');
    vi.mocked(fetchUri).mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
      arrayBuffer: () =>
        Promise.resolve(
          html.buffer.slice(html.byteOffset, html.byteOffset + html.byteLength)
        ),
    } as Response);

    const result = await imageProxyHandler({
      url: 'ar://bad-html-asset',
      width: 420,
      height: undefined,
      quality: 75,
      format: 'webp',
    });

    expect(result).toBeInstanceOf(NextResponse);
    expect(result.status).toBe(415);
    expect(await result.json()).toEqual({
      status: 'error',
      message: 'Unsupported image format',
    });
    expect(writeMediaCache).not.toHaveBeenCalled();
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('url=ar://bad-html-asset'),
      }),
      expect.objectContaining({
        level: 'error',
        extra: expect.objectContaining({
          url: 'ar://bad-html-asset',
          reason: 'non_image_content_type',
        }),
      })
    );
  });

  it('should return 415 for JSON bodies sniffed by magic', async () => {
    const json = Buffer.from('{"foo":"bar"}');
    vi.mocked(fetchUri).mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/octet-stream' }),
      arrayBuffer: () =>
        Promise.resolve(
          json.buffer.slice(json.byteOffset, json.byteOffset + json.byteLength)
        ),
    } as Response);

    const result = await imageProxyHandler({
      url: 'ar://json-metadata',
      width: undefined,
      height: undefined,
      quality: 75,
      format: 'webp',
    });

    expect(result.status).toBe(415);
    expect(writeMediaCache).not.toHaveBeenCalled();
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('url=ar://json-metadata'),
      }),
      expect.objectContaining({
        level: 'error',
        extra: expect.objectContaining({
          url: 'ar://json-metadata',
          reason: 'unrecognized_magic',
        }),
      })
    );
  });

  it('should return 415 when sharp rejects unsupported format', async () => {
    toBuffer.mockRejectedValueOnce(
      new Error('Input buffer contains unsupported image format')
    );
    vi.mocked(fetchUri).mockResolvedValue(mockOkImageResponse());

    const result = await imageProxyHandler({
      url: 'https://example.com/corrupt.png',
      width: 100,
      height: undefined,
      quality: 75,
      format: 'webp',
    });

    expect(result.status).toBe(415);
    expect(writeMediaCache).not.toHaveBeenCalled();
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('url=https://example.com/corrupt.png'),
      }),
      expect.objectContaining({
        level: 'error',
        extra: expect.objectContaining({
          url: 'https://example.com/corrupt.png',
          reason: 'sharp_unsupported_format',
        }),
      })
    );
  });

  it('should process ICO favicon bytes fetched from ar://', async () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const ico = Buffer.alloc(6 + 16 + png.length);
    ico.writeUInt16LE(0, 0);
    ico.writeUInt16LE(1, 2);
    ico.writeUInt16LE(1, 4);
    ico.writeUInt8(16, 6);
    ico.writeUInt8(16, 7);
    ico.writeUInt32LE(png.length, 14);
    ico.writeUInt32LE(22, 18);
    png.copy(ico, 22);

    vi.mocked(fetchUri).mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/x-icon' }),
      arrayBuffer: () =>
        Promise.resolve(
          ico.buffer.slice(ico.byteOffset, ico.byteOffset + ico.byteLength)
        ),
    } as Response);

    const result = await imageProxyHandler({
      url: 'ar://58qRiy_HS-hFRDLFJcxZkoeO2GT_m1Ig2ZCk4ndzjpI',
      width: 420,
      height: undefined,
      quality: 75,
      format: 'webp',
    });

    expect(result.status).toBe(200);
    expect(result.headers.get('Content-Type')).toBe('image/webp');
  });
});
