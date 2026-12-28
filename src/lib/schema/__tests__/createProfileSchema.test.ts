import { describe, it, expect } from 'vitest';
import createProfileSchema from '@/lib/schema/createProfileSchema';

describe('createProfileSchema avatar', () => {
  it.each([
    'ar://abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ',
    'https://example.com/avatar.png',
  ])('accepts %s', (avatar) => {
    const result = createProfileSchema.safeParse({ avatar });
    expect(result.success && result.data.avatar).toBe(avatar);
  });

  it('turns an empty avatar into null', () => {
    const result = createProfileSchema.safeParse({ avatar: '  ' });
    expect(result.success && result.data.avatar).toBeNull();
  });

  it('leaves avatar undefined when omitted', () => {
    const result = createProfileSchema.safeParse({});
    expect(result.success && result.data.avatar).toBeUndefined();
  });
});
