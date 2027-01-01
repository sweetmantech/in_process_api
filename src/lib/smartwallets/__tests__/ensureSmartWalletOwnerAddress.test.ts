import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAddress } from 'viem';
import isCoinbaseSmartWallet from '../isCoinbaseSmartWallet';
import isSmartWalletOwnerAddress from '../isSmartWalletOwnerAddress';
import { sendUserOperation } from '@/lib/coinbase/sendUserOperation';
import { withSmartWalletOwnerLock } from '../withSmartWalletOwnerLock';
import ensureSmartWalletOwnerAddress from '../ensureSmartWalletOwnerAddress';

vi.mock('../isCoinbaseSmartWallet', () => ({ default: vi.fn() }));
vi.mock('../isSmartWalletOwnerAddress', () => ({ default: vi.fn() }));
vi.mock('@/lib/coinbase/sendUserOperation', () => ({
  sendUserOperation: vi.fn(),
}));
vi.mock('../withSmartWalletOwnerLock', () => ({
  withSmartWalletOwnerLock: vi.fn(
    async (_walletAddress: unknown, fn: () => Promise<unknown>) => fn()
  ),
}));
vi.mock('@/lib/consts', () => ({ IS_TESTNET: false, CHAIN_ID: 8453 }));

const mockIsDeployed = vi.mocked(isCoinbaseSmartWallet);
const mockIsOwner = vi.mocked(isSmartWalletOwnerAddress);
const mockSendUserOp = vi.mocked(sendUserOperation);
const mockOwnerLock = vi.mocked(withSmartWalletOwnerLock);

const ownerAddress = getAddress('0x2222222222222222222222222222222222222222');
const smartAccountAddress = getAddress(
  '0x1111111111111111111111111111111111111111'
);
const smartAccount = {
  address: smartAccountAddress,
} as never;

describe('ensureSmartWalletOwnerAddress', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('when smart wallet is already deployed', () => {
    beforeEach(() => mockIsDeployed.mockResolvedValue(true));

    it('does nothing when address is already an owner', async () => {
      mockIsOwner.mockResolvedValue(true);
      await ensureSmartWalletOwnerAddress(smartAccount, ownerAddress);
      expect(mockSendUserOp).not.toHaveBeenCalled();
      expect(mockOwnerLock).not.toHaveBeenCalled();
    });

    it('sends addOwnerAddress user operation when address is not yet an owner', async () => {
      mockIsOwner.mockResolvedValue(false);
      mockSendUserOp.mockResolvedValue({ transactionHash: '0xabc' } as never);

      await ensureSmartWalletOwnerAddress(smartAccount, ownerAddress);

      expect(mockOwnerLock).toHaveBeenCalledOnce();
      expect(mockSendUserOp).toHaveBeenCalledOnce();
      const call = mockSendUserOp.mock.calls[0][0];
      expect(call.smartAccount).toBe(smartAccount);
      expect(call.network).toBe('base');
      expect(call.calls[0].to).toBe(smartAccountAddress);
    });
  });

  describe('when smart wallet is not yet deployed', () => {
    beforeEach(() => mockIsDeployed.mockResolvedValue(false));

    it('skips isOwnerAddress check and sends addOwnerAddress to deploy and register owner', async () => {
      mockSendUserOp.mockResolvedValue({ transactionHash: '0xabc' } as never);

      await ensureSmartWalletOwnerAddress(smartAccount, ownerAddress);

      expect(mockIsOwner).not.toHaveBeenCalled();
      expect(mockOwnerLock).toHaveBeenCalledOnce();
      expect(mockSendUserOp).toHaveBeenCalledOnce();
      const call = mockSendUserOp.mock.calls[0][0];
      expect(call.smartAccount).toBe(smartAccount);
      expect(call.network).toBe('base');
      expect(call.calls[0].to).toBe(smartAccountAddress);
    });
  });

  describe('when another caller registers the owner first', () => {
    it('skips the user operation if the owner is present after the lock is acquired', async () => {
      mockIsDeployed.mockResolvedValueOnce(false).mockResolvedValue(true);
      mockIsOwner.mockResolvedValue(true);

      await ensureSmartWalletOwnerAddress(smartAccount, ownerAddress);

      expect(mockOwnerLock).toHaveBeenCalledOnce();
      expect(mockSendUserOp).not.toHaveBeenCalled();
    });

    it('succeeds if addOwnerAddress reverts after the owner is already registered', async () => {
      mockIsDeployed.mockResolvedValue(true);
      mockIsOwner
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(false)
        .mockResolvedValueOnce(true);
      mockSendUserOp.mockRejectedValue(
        new Error(
          'failed to prepare calls: failed to estimate gas for user operation: useroperation reverted: execution reverted'
        )
      );

      await expect(
        ensureSmartWalletOwnerAddress(smartAccount, ownerAddress)
      ).resolves.toBeUndefined();
    });

    it('rethrows if addOwnerAddress fails and the address is still not an owner', async () => {
      mockIsDeployed.mockResolvedValue(true);
      mockIsOwner.mockResolvedValue(false);
      const error = new Error(
        'failed to prepare calls: failed to estimate gas for user operation: useroperation reverted: execution reverted'
      );
      mockSendUserOp.mockRejectedValue(error);

      await expect(
        ensureSmartWalletOwnerAddress(smartAccount, ownerAddress)
      ).rejects.toThrow(error);
    });
  });
});
