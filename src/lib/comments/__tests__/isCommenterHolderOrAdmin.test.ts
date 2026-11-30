import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/viem/publicClient', () => ({
  getPublicClient: vi.fn(),
}));

import { getPublicClient } from '@/lib/viem/publicClient';
import isCommenterHolderOrAdmin from '../isCommenterHolderOrAdmin';

const COLLECTION = '0xcollection000000000000000000000000000001';
const COMMENTER = '0xcommenter000000000000000000000000000001';

describe('isCommenterHolderOrAdmin', () => {
  const readContract = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPublicClient).mockReturnValue({
      readContract,
    } as never);
  });

  it('returns true when the commenter holds the token', async () => {
    readContract
      .mockResolvedValueOnce(1n)
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(0n);

    await expect(
      isCommenterHolderOrAdmin({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBe(true);
  });

  it('returns true when the commenter has collection permission', async () => {
    readContract
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(2n)
      .mockResolvedValueOnce(0n);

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
    readContract
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(4n);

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
    readContract
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(0n)
      .mockResolvedValueOnce(0n);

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
