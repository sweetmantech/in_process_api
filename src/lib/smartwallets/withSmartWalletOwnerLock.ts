import type { Address } from 'viem';
import { acquireLock, releaseLock } from '@/lib/redis/acquireLock';

const LOCK_TTL_MS = 90_000;
const MAX_WAIT_MS = 120_000;

export async function withSmartWalletOwnerLock<T>(
  walletAddress: Address,
  fn: () => Promise<T>
): Promise<T> {
  const lock = await acquireLock(
    `smart-wallet-owner-lock:${walletAddress.toLowerCase()}`,
    LOCK_TTL_MS,
    MAX_WAIT_MS
  );
  try {
    return await fn();
  } finally {
    await releaseLock(lock);
  }
}
