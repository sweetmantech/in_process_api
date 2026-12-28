import { describe, it, expect, beforeAll } from 'vitest';
import isSupabaseStorageUrl from '@/lib/supabase/storage/isSupabaseStorageUrl';

const SUPABASE_URL = 'https://project.supabase.co';

beforeAll(() => {
  process.env.SUPABASE_URL = SUPABASE_URL;
});

describe('isSupabaseStorageUrl', () => {
  it('accepts a file in the In Process bucket', () => {
    expect(
      isSupabaseStorageUrl(
        `${SUPABASE_URL}/storage/v1/object/public/in_process_files/abc`
      )
    ).toBe(true);
  });

  it.each([
    `${SUPABASE_URL}/storage/v1/object/public/in_process_files/`,
    `${SUPABASE_URL}/storage/v1/object/public/other/abc`,
    'https://example.com/avatar.png',
    'ar://abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ',
  ])('rejects %s', (url) => {
    expect(isSupabaseStorageUrl(url)).toBe(false);
  });
});
