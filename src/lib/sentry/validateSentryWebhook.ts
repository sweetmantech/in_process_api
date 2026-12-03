import { createHmac, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

const validateSentryWebhook = async <T>(
  req: NextRequest,
  clientSecret: string | undefined
): Promise<T | NextResponse> => {
  const body = await req.text();
  const signature = req.headers.get('sentry-hook-signature') ?? '';
  const expected = createHmac('sha256', clientSecret ?? '')
    .update(body, 'utf8')
    .digest('hex');

  const valid =
    !!clientSecret &&
    signature.length === expected.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid) {
    return NextResponse.json({ message: 'Invalid signature' }, { status: 401 });
  }

  return JSON.parse(body) as T;
};

export default validateSentryWebhook;
