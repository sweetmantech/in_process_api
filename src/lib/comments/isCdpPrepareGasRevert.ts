function isCdpPrepareGasRevert(message: string): boolean {
  const lower = message.toLowerCase();
  if (!lower.includes('execution reverted')) return false;

  return (
    lower.includes('prepare calls') ||
    lower.includes('estimate gas') ||
    lower.includes('useroperation reverted')
  );
}

export default isCdpPrepareGasRevert;
