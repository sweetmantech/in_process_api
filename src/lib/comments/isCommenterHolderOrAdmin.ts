import { zoraCreator1155ImplABI } from '@zoralabs/protocol-deployments';
import type { Address } from 'viem';
import { PERMISSION_BIT_ADMIN } from '@/lib/consts';
import { getPublicClient } from '@/lib/viem/publicClient';

const isCommenterHolderOrAdmin = async ({
  collectionAddress,
  chainId,
  tokenId,
  commenter,
}: {
  collectionAddress: Address;
  chainId: number;
  tokenId: string;
  commenter: Address;
}): Promise<boolean> => {
  const publicClient = getPublicClient(chainId);
  const tokenIdBigInt = BigInt(tokenId);

  const [balanceResult, adminResult] = await publicClient.multicall({
    contracts: [
      {
        address: collectionAddress,
        abi: zoraCreator1155ImplABI,
        functionName: 'balanceOf',
        args: [commenter, tokenIdBigInt],
      },
      {
        address: collectionAddress,
        abi: zoraCreator1155ImplABI,
        functionName: 'isAdminOrRole',
        args: [commenter, tokenIdBigInt, BigInt(PERMISSION_BIT_ADMIN)],
      },
    ],
  });

  const balance =
    balanceResult.status === 'success'
      ? (balanceResult.result as bigint)
      : BigInt(0);
  const isAdmin =
    adminResult.status === 'success' ? Boolean(adminResult.result) : false;

  return balance > BigInt(0) || isAdmin;
};

export default isCommenterHolderOrAdmin;
