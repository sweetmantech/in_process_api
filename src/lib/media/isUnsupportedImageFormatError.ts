const isUnsupportedImageFormatError = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error);
  return /unsupported image format|input buffer contains unsupported/i.test(message);
};

export default isUnsupportedImageFormatError;
