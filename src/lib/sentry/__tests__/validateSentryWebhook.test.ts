import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import validateSentryWebhook from '../validateSentryWebhook';

const SECRET = 'sentry_secret';

const sign = (body: string, secret = SECRET) =>
  createHmac('sha256', secret).update(body, 'utf8').digest('hex');

const request = (body: string, signature?: string) =>
  new NextRequest('https://api.test/api/webhooks/sentry', {
    method: 'POST',
    body,
    headers: signature ? { 'sentry-hook-signature': signature } : {},
  });

describe('validateSentryWebhook', () => {
  it('returns the parsed payload for a valid signature', async () => {
    const body = JSON.stringify({ action: 'triggered' });

    const result = await validateSentryWebhook(
      request(body, sign(body)),
      SECRET
    );

    expect(result).toEqual({ action: 'triggered' });
  });

  it('rejects a signature made with another secret', async () => {
    const body = JSON.stringify({ action: 'triggered' });

    const result = await validateSentryWebhook(
      request(body, sign(body, 'other')),
      SECRET
    );

    expect(result).toBeInstanceOf(NextResponse);
    expect((result as NextResponse).status).toBe(401);
  });

  it('rejects a missing signature', async () => {
    const result = await validateSentryWebhook(request('{}'), SECRET);

    expect((result as NextResponse).status).toBe(401);
  });

  it('rejects everything when the secret is not configured', async () => {
    const body = '{}';

    const result = await validateSentryWebhook(
      request(body, sign(body, '')),
      undefined
    );

    expect((result as NextResponse).status).toBe(401);
  });
});
