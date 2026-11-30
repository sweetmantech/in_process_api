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

  const [balance, collectionPermission, tokenPermission] = await Promise.all([
    publicClient.readContract({
      address: collectionAddress,
      abi: zoraCreator1155ImplABI,
      functionName: 'balanceOf',
      args: [commenter, tokenIdBigInt],
    }),
    publicClient.readContract({
      address: collectionAddress,
      abi: zoraCreator1155ImplABI,
      functionName: 'permissions',
      args: [BigInt(0), commenter],
    }),
    publicClient.readContract({
      address: collectionAddress,
      abi: zoraCreator1155ImplABI,
      functionName: 'permissions',
      args: [tokenIdBigInt, commenter],
    }),
  ]);

  return (
    balance > BigInt(0) ||
    collectionPermission > BigInt(0) ||
    tokenPermission > BigInt(0)
  );
};

export default isCommenterHolderOrAdmin;
