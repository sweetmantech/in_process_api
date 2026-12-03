import { describe, it, expect } from 'vitest';
import formatSentryAlert from '../formatSentryAlert';
import type { SentryEvent } from '../types';

const WALLET = '0x1234567890abcdef1234567890abcdef12345678';

const uploadEvent: SentryEvent = {
  title: 'Error: Supabase upload failed (status 503, attempt 3): fetch failed',
  culprit: 'withUploadErrorMessage(lib/metadata/withUploadErrorMessage)',
  level: 'error',
  environment: 'production',
  release: '650b995a7baf',
  timestamp: 1764770400,
  web_url: 'https://voice-first-llc.sentry.io/issues/123/events/abc/',
  tags: [
    ['app', 'web'],
    ['area', 'create-upload'],
    ['flow', 'bulk'],
    ['mime_type', 'image/png'],
    ['wallet', WALLET],
    ['username', 'alice'],
    ['browser', 'Chrome 142'],
    ['os', 'Windows 10'],
    ['url', 'https://inprocess.world/create'],
  ],
  contexts: { upload: { fileSize: 5 * 1024 * 1024, online: false } },
  exception: {
    values: [
      {
        type: 'Error',
        value: 'Supabase upload failed (status 503, attempt 3): fetch failed',
        mechanism: { type: 'generic', handled: true },
        stacktrace: {
          frames: [
            {
              filename: 'app:///lib/supabase/storage/uploadToSupabase.ts',
              function: 'uploadToSupabase',
              lineno: 30,
              in_app: true,
            },
            {
              filename: 'node_modules/@supabase/storage-js/dist/index.js',
              function: 'upload',
              lineno: 99,
              in_app: false,
            },
          ],
        },
      },
    ],
  },
};

describe('formatSentryAlert', () => {
  it('includes app, environment, error, location, user and upload context', () => {
    const text = formatSentryAlert(uploadEvent, 'New issue → Telegram');

    expect(text).toContain('🚨 SENTRY ALERT — web · production');
    expect(text).toContain('Supabase upload failed (status 503, attempt 3)');
    expect(text).toContain('error    : Error: Supabase upload failed');
    expect(text).toContain(
      'at       : app:///lib/supabase/storage/uploadToSupabase.ts:30 in uploadToSupabase'
    );
    expect(text).toContain('user     : alice (0x1234…5678)');
    expect(text).toContain(`wallet   : ${WALLET}`);
    expect(text).toContain(
      'area     : create-upload · flow: bulk · mime: image/png'
    );
    expect(text).toContain('upload   : 5.00 MB · online: false');
    expect(text).toContain('client   : Chrome 142 · Windows 10');
    expect(text).toContain('page     : https://inprocess.world/create');
    expect(text).toContain('release  : 650b995a7baf');
    expect(text).toContain('rule     : New issue → Telegram');
    expect(text).toContain('when     : 2025-12-03 14:00:00 UTC');
    expect(text).toContain(
      'link     : https://voice-first-llc.sentry.io/issues/123/events/abc/'
    );
  });

  it('shows the request for api errors and omits missing fields', () => {
    const text = formatSentryAlert({
      title: 'TypeError: Cannot read properties of undefined',
      level: 'error',
      environment: 'production',
      tags: [
        ['app', 'api'],
        ['runtime', 'node'],
      ],
      request: {
        method: 'POST',
        url: 'https://api.inprocess.world/api/moment/create',
      },
      exception: {
        values: [{ type: 'TypeError', mechanism: { handled: false } }],
      },
    });

    expect(text).toContain('🚨 SENTRY ALERT — api · production');
    expect(text).toContain('level    : error · unhandled');
    expect(text).toContain(
      'request  : POST https://api.inprocess.world/api/moment/create'
    );
    expect(text).toContain('runtime  : node');
    expect(text).not.toContain('user');
    expect(text).not.toContain('upload');
    expect(text).not.toContain('page');
  });

  it('treats username "none" as no username', () => {
    const text = formatSentryAlert({
      title: 'x',
      tags: [
        ['wallet', WALLET],
        ['username', 'none'],
      ],
    });

    expect(text).toContain('user     : 0x1234…5678');
  });

  it('truncates to the Telegram message limit', () => {
    const text = formatSentryAlert({ title: 'x'.repeat(5000) });

    expect(text.length).toBe(4000);
    expect(text.endsWith('…')).toBe(true);
  });
});
