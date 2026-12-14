import { maxUint64, parseUnits } from 'viem';
import type { Address } from 'viem';
import type { ArtistContext } from '@/types/artist';
import type { CreateContractResult } from '@/lib/schema/createMomentSchema';
import { createMomentBatchSchema } from '@/lib/schema/createMomentSchema';
import createMomentBatch from '@/lib/moment/createMomentBatch';
import uploadInstagramDetails from '@/lib/instagram/uploadInstagramDetails';
import uploadJsonToSupabase from '@/lib/supabase/storage/uploadJsonToSupabase';
import { CHAIN_ID, REFERRAL_RECIPIENT, USDC_ADDRESS } from '@/lib/consts';
import { MomentType } from '@/types/moment';

const createMomentFromInstagramLink = async (
  url: string,
  artist: ArtistContext,
  existingCollectionAddress?: Address
): Promise<CreateContractResult> => {
  const details = await uploadInstagramDetails(url);
  if (!details) {
    throw new Error('Failed to fetch Instagram details');
  }

  const jsonObject = {
    name: details.title,
    description: details.description,
    image: details.image,
    external_url: details.externalUrl,
    content: {
      mime: details.mime,
      uri: details.uri,
    },
  };
  const metadataUri = await uploadJsonToSupabase(jsonObject);

  const contract = existingCollectionAddress
    ? { address: existingCollectionAddress }
    : { name: details.title || 'Instagram post', uri: metadataUri };

  const batchInput = createMomentBatchSchema.parse({
    contract,
    tokens: [
      {
        tokenMetadataURI: metadataUri,
        createReferral: REFERRAL_RECIPIENT,
        salesConfig: {
          type: MomentType.Erc20Mint,
          pricePerToken: parseUnits('1', 6).toString(),
          saleStart: Math.floor(Date.now() / 1000),
          saleEnd: maxUint64.toString(),
          currency: USDC_ADDRESS[CHAIN_ID],
        },
        mintToCreatorCount: 1,
        payoutRecipient: artist.primaryWallet,
      },
    ],
    account: artist.primaryWallet,
    channel: 'telegram',
  });

  const { contractAddress, tokenIds, hash, chainId } =
    await createMomentBatch(batchInput);

  return {
    contractAddress,
    tokenId: tokenIds[0]!,
    hash,
    chainId,
  };
};

export default createMomentFromInstagramLink;
