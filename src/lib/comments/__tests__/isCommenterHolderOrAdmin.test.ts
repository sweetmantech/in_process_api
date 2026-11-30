import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/viem/publicClient', () => ({
  getPublicClient: vi.fn(),
}));

import { getPublicClient } from '@/lib/viem/publicClient';
import { PERMISSION_BIT_ADMIN } from '@/lib/consts';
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
      { status: 'success', result: false },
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
    const { contracts } = multicall.mock.calls[0][0];
    expect(contracts).toHaveLength(2);
    expect(contracts[0].functionName).toBe('balanceOf');
    expect(contracts[1].functionName).toBe('isAdminOrRole');
    expect(contracts[1].args[2]).toBe(BigInt(PERMISSION_BIT_ADMIN));
  });

  it('returns true when the commenter is an admin', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 0n },
      { status: 'success', result: true },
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

  it('returns false when the commenter has no balance or admin role', async () => {
    multicall.mockResolvedValue([
      { status: 'success', result: 0n },
      { status: 'success', result: false },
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

  it('treats failed multicall legs as not allowed', async () => {
    multicall.mockResolvedValue([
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
