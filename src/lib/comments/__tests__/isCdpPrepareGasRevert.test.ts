import { describe, expect, it } from 'vitest';
import isCdpPrepareGasRevert from '../isCdpPrepareGasRevert';

describe('isCdpPrepareGasRevert', () => {
  it('matches the CDP prepare/gas opaque revert from comment UserOps', () => {
    expect(
      isCdpPrepareGasRevert(
        'failed to prepare calls: failed to estimate gas for user operation: useroperation reverted: execution reverted'
      )
    ).toBe(true);
  });

  it('rejects bare execution reverted without CDP prepare/gas context', () => {
    expect(isCdpPrepareGasRevert('execution reverted')).toBe(false);
  });

  it('rejects unrelated errors', () => {
    expect(isCdpPrepareGasRevert('boom')).toBe(false);
  });
});
