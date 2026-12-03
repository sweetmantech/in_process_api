import { NextRequest, NextResponse } from 'next/server';
import validateSentryWebhook from '@/lib/sentry/validateSentryWebhook';
import formatSentryAlert from '@/lib/sentry/formatSentryAlert';
import { postWatchDogMessage } from '@/lib/telegram/postWatchDogMessage';
import type { SentryEventAlertPayload } from '@/lib/sentry/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const validated = await validateSentryWebhook<SentryEventAlertPayload>(
      req,
      process.env.SENTRY_WEBHOOK_SECRET
    );
    if (validated instanceof NextResponse) return validated;

    const resource = req.headers.get('sentry-hook-resource');
    const event = validated.data?.event;
    if (resource !== 'event_alert' || !event) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    await postWatchDogMessage(
      process.env.TELEGRAM_WATCH_DOG_CHAT_ID!,
      formatSentryAlert(event, validated.data?.triggered_rule)
    );
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('[POST /api/webhooks/sentry]', e);
    return NextResponse.json(
      { message: e?.message ?? 'Failed' },
      { status: 500 }
    );
  }
}
