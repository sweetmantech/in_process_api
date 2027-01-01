import { type Address, encodeFunctionData } from 'viem';
import { EvmSmartAccount } from '@coinbase/cdp-sdk';
import { CHAIN_ID, IS_TESTNET } from '@/lib/consts';
import { coinbaseSmartWalletAbi } from '@/lib/abi/coinbaseSmartWalletAbi';
import { sendUserOperation } from '@/lib/coinbase/sendUserOperation';
import isCoinbaseSmartWallet from './isCoinbaseSmartWallet';
import isSmartWalletOwnerAddress from './isSmartWalletOwnerAddress';
import { withSmartWalletOwnerLock } from './withSmartWalletOwnerLock';

const isRegisteredOwner = async (
  smartWalletAddress: Address,
  ownerAddress: Address
): Promise<boolean> => {
  const isDeployed = await isCoinbaseSmartWallet(smartWalletAddress, CHAIN_ID);
  if (!isDeployed) return false;
  return isSmartWalletOwnerAddress(smartWalletAddress, ownerAddress);
};

const addOwnerAddress = async (
  smartAccount: EvmSmartAccount,
  ownerAddress: Address
): Promise<void> => {
  const network = IS_TESTNET ? 'base-sepolia' : 'base';
  await sendUserOperation({
    smartAccount,
    network,
    calls: [
      {
        to: smartAccount.address as Address,
        data: encodeFunctionData({
          abi: coinbaseSmartWalletAbi,
          functionName: 'addOwnerAddress',
          args: [ownerAddress],
        }),
      },
    ],
  });
};

const ensureSmartWalletOwnerAddress = async (
  smartAccount: EvmSmartAccount,
  ownerAddress: Address
): Promise<void> => {
  const smartWalletAddress = smartAccount.address as Address;
  if (await isRegisteredOwner(smartWalletAddress, ownerAddress)) return;

  await withSmartWalletOwnerLock(smartWalletAddress, async () => {
    if (await isRegisteredOwner(smartWalletAddress, ownerAddress)) return;

    try {
      await addOwnerAddress(smartAccount, ownerAddress);
    } catch (error) {
      if (await isRegisteredOwner(smartWalletAddress, ownerAddress)) return;
      throw error;
    }
  });
};

export default ensureSmartWalletOwnerAddress;
