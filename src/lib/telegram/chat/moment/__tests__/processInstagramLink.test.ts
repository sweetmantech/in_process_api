import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Address } from 'viem';

vi.mock('../createMomentFromInstagramLink', () => ({ default: vi.fn() }));
vi.mock('@/lib/telegram/chat/messaging/sendReadyMessage', () => ({
  default: vi.fn(),
}));
vi.mock('@/lib/telegram/chat/messaging/sendArtistCollage', () => ({
  default: vi.fn(),
}));
vi.mock(
  '@/lib/telegram/chat/collection/clearSelectedCollectionAddress',
  () => ({ default: vi.fn() })
);
vi.mock('@/lib/telegram/chat/collection/getCollectionAddress', () => ({
  default: vi.fn(),
}));
vi.mock('../postMomentPending', () => ({ default: vi.fn() }));

import createMomentFromInstagramLink from '../createMomentFromInstagramLink';
import sendReadyMessage from '@/lib/telegram/chat/messaging/sendReadyMessage';
import sendArtistCollage from '@/lib/telegram/chat/messaging/sendArtistCollage';
import clearSelectedCollectionAddress from '@/lib/telegram/chat/collection/clearSelectedCollectionAddress';
import getCollectionAddress from '@/lib/telegram/chat/collection/getCollectionAddress';
import postMomentPending from '../postMomentPending';
import { TELEGRAM_INSTAGRAM_FETCH_FAILED_MESSAGE } from '@/lib/telegram/chat/consts';
import processInstagramLink from '../processInstagramLink';

const ARTIST_ADDRESS = '0x0000000000000000000000000000000000000123' as Address;
const ARTIST_CONTEXT = {
  artistId: 'artist-uuid-123',
  primaryWallet: ARTIST_ADDRESS,
  wallets: [{ address: ARTIST_ADDRESS, type: 'external' as const }],
};
const IG_URL = 'https://www.instagram.com/reel/xyz/';

const makeThread = () => ({
  post: vi.fn().mockResolvedValue(undefined),
  startTyping: vi.fn().mockResolvedValue(undefined),
  channelId: 'telegram:chat-ig',
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCollectionAddress).mockResolvedValue({
    collectionAddress: null,
    explicitSelection: false,
  });
  vi.mocked(createMomentFromInstagramLink).mockResolvedValue({
    contractAddress: '0xContract' as Address,
    tokenId: '7',
  } as never);
  vi.mocked(postMomentPending).mockResolvedValue(undefined);
  vi.mocked(sendReadyMessage).mockResolvedValue(undefined);
  vi.mocked(sendArtistCollage).mockResolvedValue(undefined);
});

describe('processInstagramLink', () => {
  it('no-ops when artist is null', async () => {
    const thread = makeThread();
    await processInstagramLink(thread as never, IG_URL, null);
    expect(createMomentFromInstagramLink).not.toHaveBeenCalled();
  });

  it('posts pending, mints, and sends ready + collage', async () => {
    const thread = makeThread();

    await processInstagramLink(thread as never, IG_URL, ARTIST_CONTEXT);

    expect(postMomentPending).toHaveBeenCalledWith(thread);
    expect(thread.startTyping).toHaveBeenCalled();
    expect(createMomentFromInstagramLink).toHaveBeenCalledWith(
      IG_URL,
      ARTIST_CONTEXT,
      undefined
    );
    expect(sendReadyMessage).toHaveBeenCalledWith(thread, '0xContract', '7');
    expect(sendArtistCollage).toHaveBeenCalledWith(thread, ARTIST_ADDRESS);
    expect(clearSelectedCollectionAddress).not.toHaveBeenCalled();
  });

  it('clears an explicit collection selection after mint', async () => {
    const collection = '0x3333333333333333333333333333333333333333' as Address;
    vi.mocked(getCollectionAddress).mockResolvedValue({
      collectionAddress: collection,
      explicitSelection: true,
    });
    const thread = makeThread();

    await processInstagramLink(thread as never, IG_URL, ARTIST_CONTEXT);

    expect(createMomentFromInstagramLink).toHaveBeenCalledWith(
      IG_URL,
      ARTIST_CONTEXT,
      collection
    );
    expect(clearSelectedCollectionAddress).toHaveBeenCalledWith(thread);
  });

  it('posts a friendly message when Instagram details cannot be fetched', async () => {
    vi.mocked(createMomentFromInstagramLink).mockRejectedValue(
      new Error('Failed to fetch Instagram details')
    );
    const thread = makeThread();

    await processInstagramLink(thread as never, IG_URL, ARTIST_CONTEXT);

    expect(thread.post).toHaveBeenCalledWith(
      TELEGRAM_INSTAGRAM_FETCH_FAILED_MESSAGE
    );
    expect(sendReadyMessage).not.toHaveBeenCalled();
  });
});
