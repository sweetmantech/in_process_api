import { describe, it, expect } from 'vitest';
import createProfileSchema from '@/lib/schema/createProfileSchema';

const AR_URI = `ar://${'a'.repeat(21)}-_${'B'.repeat(20)}`;

describe('createProfileSchema avatar', () => {
  it('accepts an Arweave URI', () => {
    const result = createProfileSchema.safeParse({ avatar: AR_URI });
    expect(result.success && result.data.avatar).toBe(AR_URI);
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
    'https://project.supabase.co/storage/v1/object/public/in_process_files/abc',
    'https://arweave.net/abc',
    'ar://short',
    `ar://${'a'.repeat(44)}`,
    `ar://${'a'.repeat(42)}!`,
  ])('rejects %s', (avatar) => {
    expect(createProfileSchema.safeParse({ avatar }).success).toBe(false);
  });
});
