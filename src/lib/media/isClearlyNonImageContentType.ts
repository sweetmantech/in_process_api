/** True when Content-Type is unambiguously not a raster image we can proxy. */
const isClearlyNonImageContentType = (contentType: string | null | undefined): boolean => {
  if (!contentType) return false;

  const type = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!type || type.startsWith('image/')) return false;
  // Ambiguous — rely on magic bytes instead.
  if (type === 'application/octet-stream' || type === 'binary/octet-stream') {
    return false;
  }

  if (type.startsWith('text/')) return true;
  if (type.startsWith('video/')) return true;
  if (type.startsWith('audio/')) return true;
  if (
    type === 'application/json' ||
    type === 'application/xml' ||
    type === 'application/pdf' ||
    type === 'application/javascript'
  ) {
    return true;
  }

  return false;
};

export default isClearlyNonImageContentType;
