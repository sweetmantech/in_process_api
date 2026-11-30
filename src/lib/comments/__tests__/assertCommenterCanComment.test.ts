import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../isCommenterHolderOrAdmin', () => ({
  default: vi.fn(),
}));

import COMMENT_HOLDER_ERROR_MESSAGE from '../commentHolderErrorMessage';
import isCommenterHolderOrAdmin from '../isCommenterHolderOrAdmin';
import assertCommenterCanComment from '../assertCommenterCanComment';

const COLLECTION = '0xcollection000000000000000000000000000001';
const COMMENTER = '0xcommenter000000000000000000000000000001';

describe('assertCommenterCanComment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('resolves when the commenter is allowed', async () => {
    vi.mocked(isCommenterHolderOrAdmin).mockResolvedValue(true);

    await expect(
      assertCommenterCanComment({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).resolves.toBeUndefined();
  });

  it('throws the holder message when the commenter is not allowed', async () => {
    vi.mocked(isCommenterHolderOrAdmin).mockResolvedValue(false);

    await expect(
      assertCommenterCanComment({
        collectionAddress: COLLECTION as `0x${string}`,
        chainId: 8453,
        tokenId: '9',
        commenter: COMMENTER as `0x${string}`,
      })
    ).rejects.toThrow(COMMENT_HOLDER_ERROR_MESSAGE);
  });
});
