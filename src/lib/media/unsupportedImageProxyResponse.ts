import * as Sentry from '@sentry/nextjs';
import { NextResponse } from 'next/server';

type UnsupportedImageProxyDetails = {
  url: string;
  upstreamStatus?: number;
  contentType?: string | null;
  byteLength: number;
  magicHex: string;
  reason: string;
};

const unsupportedImageProxyResponse = (details: UnsupportedImageProxyDetails) => {
  console.error('Image proxy unsupported format', details);

  // Keep this as an error-level Sentry event so the existing
  // Sentry → /api/webhooks/sentry → Telegram alert path still fires,
  // while the HTTP response stays 415 (not an unhandled 500).
  const error = new Error(
    `Unsupported image format (${details.reason}) url=${details.url} contentType=${details.contentType ?? 'none'} magic=${details.magicHex} bytes=${details.byteLength}`
  );
  Sentry.captureException(error, {
    level: 'error',
    tags: {
      area: 'image_proxy',
      image_proxy_reason: details.reason,
    },
    extra: details,
  });

  return NextResponse.json(
    { status: 'error', message: 'Unsupported image format' },
    { status: 415 }
  );
};

export const bufferMagicHex = (buffer: Buffer, length = 16): string =>
  buffer.subarray(0, Math.min(length, buffer.length)).toString('hex');

export default unsupportedImageProxyResponse;
