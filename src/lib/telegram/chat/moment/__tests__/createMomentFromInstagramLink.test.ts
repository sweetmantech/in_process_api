import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Address } from 'viem';

vi.mock('@/lib/instagram/uploadInstagramDetails', () => ({ default: vi.fn() }));
vi.mock('@/lib/supabase/storage/uploadJsonToSupabase', () => ({
  default: vi.fn(),
}));
vi.mock('@/lib/moment/createMomentBatch', () => ({ default: vi.fn() }));
vi.mock('@/lib/consts', () => ({
  CHAIN_ID: 8453,
  REFERRAL_RECIPIENT: '0x1111111111111111111111111111111111111111',
  USDC_ADDRESS: {
    8453: '0x2222222222222222222222222222222222222222',
  },
  IS_TESTNET: false,
}));

import uploadInstagramDetails from '@/lib/instagram/uploadInstagramDetails';
import uploadJsonToSupabase from '@/lib/supabase/storage/uploadJsonToSupabase';
import createMomentBatch from '@/lib/moment/createMomentBatch';
import { INSTAGRAM_CAROUSEL_MIME } from '@/types/carousel';
import createMomentFromInstagramLink from '../createMomentFromInstagramLink';

const ARTIST_ADDRESS = '0x0000000000000000000000000000000000000123' as Address;
const ARTIST_CONTEXT = {
  artistId: 'artist-uuid-123',
  primaryWallet: ARTIST_ADDRESS,
  wallets: [{ address: ARTIST_ADDRESS, type: 'external' as const }],
};
const IG_URL = 'https://www.instagram.com/p/abc123/';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(uploadInstagramDetails).mockResolvedValue({
    image: 'https://supabase/poster',
    mime: 'video/mp4',
    uri: 'https://supabase/video',
    title: '@artist on Instagram',
    description: 'caption',
    externalUrl: IG_URL,
  });
  vi.mocked(uploadJsonToSupabase).mockResolvedValue('https://supabase/meta.json');
  vi.mocked(createMomentBatch).mockResolvedValue({
    contractAddress: '0xContract' as Address,
    tokenIds: ['1'],
    hash: '0x1111111111111111111111111111111111111111111111111111111111111111',
    chainId: 8453,
  } as never);
});

describe('createMomentFromInstagramLink', () => {
  it('throws when Instagram details cannot be fetched', async () => {
    vi.mocked(uploadInstagramDetails).mockResolvedValue(null);

    await expect(
      createMomentFromInstagramLink(IG_URL, ARTIST_CONTEXT)
    ).rejects.toThrow('Failed to fetch Instagram details');
  });

  it('uploads metadata with external_url and content from rehosted media', async () => {
    await createMomentFromInstagramLink(IG_URL, ARTIST_CONTEXT);

    expect(uploadJsonToSupabase).toHaveBeenCalledWith({
      name: '@artist on Instagram',
      description: 'caption',
      image: 'https://supabase/poster',
      external_url: IG_URL,
      content: {
        mime: 'video/mp4',
        uri: 'https://supabase/video',
      },
    });
  });

  it('mints via createMomentBatch with telegram channel', async () => {
    const result = await createMomentFromInstagramLink(IG_URL, ARTIST_CONTEXT);

    expect(createMomentBatch).toHaveBeenCalledOnce();
    const input = vi.mocked(createMomentBatch).mock.calls[0][0];
    expect(input.channel).toBe('telegram');
    expect(input.account).toBe(ARTIST_ADDRESS);
    expect(result.tokenId).toBe('1');
  });

  it('uses an existing collection address when provided', async () => {
    const collection = '0x3333333333333333333333333333333333333333' as Address;

    await createMomentFromInstagramLink(IG_URL, ARTIST_CONTEXT, collection);

    const input = vi.mocked(createMomentBatch).mock.calls[0][0];
    expect(input.contract).toEqual({ address: collection });
  });

  it('preserves carousel mime in metadata content', async () => {
    vi.mocked(uploadInstagramDetails).mockResolvedValue({
      image: 'https://supabase/a',
      mime: INSTAGRAM_CAROUSEL_MIME,
      uri: 'https://supabase/carousel.json',
      title: '@artist on Instagram',
      description: 'album',
      externalUrl: IG_URL,
    });

    await createMomentFromInstagramLink(IG_URL, ARTIST_CONTEXT);

    expect(uploadJsonToSupabase).toHaveBeenCalledWith(
      expect.objectContaining({
        content: {
          mime: INSTAGRAM_CAROUSEL_MIME,
          uri: 'https://supabase/carousel.json',
        },
      })
    );
  });
});
