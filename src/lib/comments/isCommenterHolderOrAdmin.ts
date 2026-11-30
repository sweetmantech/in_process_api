import { zoraCreator1155ImplABI } from '@zoralabs/protocol-deployments';
import type { Address } from 'viem';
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

  const results = await publicClient.multicall({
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
        functionName: 'permissions',
        args: [BigInt(0), commenter],
      },
      {
        address: collectionAddress,
        abi: zoraCreator1155ImplABI,
        functionName: 'permissions',
        args: [tokenIdBigInt, commenter],
      },
    ],
  });

  return results.some(
    (result) =>
      result.status === 'success' && (result.result as bigint) > BigInt(0)
  );
};

export default isCommenterHolderOrAdmin;
