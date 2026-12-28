import { describe, it, expect, beforeAll } from 'vitest';
import createProfileSchema from '@/lib/schema/createProfileSchema';

const SUPABASE_URL = 'https://project.supabase.co';
const STORAGE = `${SUPABASE_URL}/storage/v1/object/public/in_process_files`;

beforeAll(() => {
  process.env.SUPABASE_URL = SUPABASE_URL;
});

describe('createProfileSchema avatar', () => {
  it('accepts an In Process storage URL', () => {
    const result = createProfileSchema.safeParse({
      avatar: `${STORAGE}/abc-123`,
    });
    expect(result.success && result.data.avatar).toBe(`${STORAGE}/abc-123`);
  });

  it('turns an empty avatar into null', () => {
    const result = createProfileSchema.safeParse({ avatar: '' });
    expect(result.success && result.data.avatar).toBeNull();
  });

  it('leaves avatar undefined when omitted', () => {
    const result = createProfileSchema.safeParse({});
    expect(result.success && result.data.avatar).toBeUndefined();
  });

  it.each([
    'https://evil.example.com/avatar.png',
    `${SUPABASE_URL}/storage/v1/object/public/other_bucket/abc`,
    `${STORAGE}/`,
    'not a url',
  ])('rejects %s', (avatar) => {
    expect(createProfileSchema.safeParse({ avatar }).success).toBe(false);
  });
});
