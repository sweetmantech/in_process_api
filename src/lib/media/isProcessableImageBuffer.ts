import isHeicBuffer from './isHeicBuffer';
import isIcoBuffer from './isIcoBuffer';
import isTiffBuffer from './isTiffBuffer';
import readFtypBrands from './readFtypBrands';

const isJpegBuffer = (buffer: Buffer): boolean =>
  buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

const isPngBuffer = (buffer: Buffer): boolean =>
  buffer.length >= 8 &&
  buffer[0] === 0x89 &&
  buffer[1] === 0x50 &&
  buffer[2] === 0x4e &&
  buffer[3] === 0x47 &&
  buffer[4] === 0x0d &&
  buffer[5] === 0x0a &&
  buffer[6] === 0x1a &&
  buffer[7] === 0x0a;

const isGifBuffer = (buffer: Buffer): boolean => {
  if (buffer.length < 6) return false;
  const header = buffer.toString('ascii', 0, 6);
  return header === 'GIF87a' || header === 'GIF89a';
};

const isWebpBuffer = (buffer: Buffer): boolean =>
  buffer.length >= 12 &&
  buffer.toString('ascii', 0, 4) === 'RIFF' &&
  buffer.toString('ascii', 8, 12) === 'WEBP';

const isAvifBuffer = (buffer: Buffer): boolean =>
  readFtypBrands(buffer).some((brand) => brand === 'avif' || brand === 'avis');

/** True when buffer magic looks like a format we can prepare for sharp. */
const isProcessableImageBuffer = (buffer: Buffer): boolean =>
  isJpegBuffer(buffer) ||
  isPngBuffer(buffer) ||
  isGifBuffer(buffer) ||
  isWebpBuffer(buffer) ||
  isAvifBuffer(buffer) ||
  isHeicBuffer(buffer) ||
  isIcoBuffer(buffer) ||
  isTiffBuffer(buffer);

export default isProcessableImageBuffer;
