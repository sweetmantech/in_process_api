import type { Address } from 'viem';
import COMMENT_HOLDER_ERROR_MESSAGE from '@/lib/comments/commentHolderErrorMessage';
import isCommenterHolderOrAdmin from '@/lib/comments/isCommenterHolderOrAdmin';

const assertCommenterCanComment = async ({
  collectionAddress,
  chainId,
  tokenId,
  commenter,
}: {
  collectionAddress: Address;
  chainId: number;
  tokenId: string;
  commenter: Address;
}): Promise<void> => {
  const allowed = await isCommenterHolderOrAdmin({
    collectionAddress,
    chainId,
    tokenId,
    commenter,
  });
  if (!allowed) {
    throw new Error(COMMENT_HOLDER_ERROR_MESSAGE);
  }
};

export default assertCommenterCanComment;
