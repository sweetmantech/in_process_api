import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/viem/publicClient', () => ({
  getPublicClient: vi.fn(),
}));

import { getPublicClient } from '@/lib/viem/publicClient';
import isCommenterHolderOrAdmin from '../isCommenterHolderOrAdmin';

const COLLECTION = '0xcollection000000000000000000000000000001';
const COMMENTER = '0xcommenter000000000000000000000000000001';

describe('isCommenterHolderOrAdmin', () => {
  const multicall = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPublicClient).mockReturnValue({
      multicall,
    } as never);
  });

  it('returns true when the commenter holds the token', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 1n },
      { status: 'success', result: 0n },
      { status: 'success', result: 0n },
    ]);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(true);

    expect(multicall).toHaveBeenCalledTimes(1);
    expect(multicall.mock.calls[0][0].contracts).toHaveLength(3);
  });

  it('returns true when the commenter has collection permission', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 0n },
      { status: 'success', result: 2n },
      { status: 'success', result: 0n },
    ]);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(true);
  });

  it('returns true when the commenter has token permission', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 0n },
      { status: 'success', result: 0n },
      { status: 'success', result: 4n },
    ]);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(true);
  });

  it('returns false when the commenter has no balance or permission', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 0n },
      { status: 'success', result: 0n },
      { status: 'success', result: 0n },
    ]);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(false);
  });

  it('ignores failed multicall results', async () => {
    multicall.mockResolvedValue([
      { status: 'failure', error: new Error('revert') },
      { status: 'failure', error: new Error('revert') },
      { status: 'failure', error: new Error('revert') },
    ]);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(false);
  });
});
