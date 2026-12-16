const isTiffBuffer = (buffer: Buffer): boolean => {
  if (buffer.length < 4) return false;
  const magic = buffer.toString('hex', 0, 4);
  return magic === '49492a00' || magic === '4d4d002a';
};

export default isTiffBuffer;
