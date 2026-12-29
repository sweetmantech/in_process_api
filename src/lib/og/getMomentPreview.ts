import { imageMeta } from 'image-meta';
import sharp from 'sharp';
import { ImageMetadata } from '@/types/og';
import prepareImageBufferForSharp from '@/lib/media/prepareImageBufferForSharp';
import fetchUriWithRetries from './fetchUriWithRetries';

const MAX_PREVIEW_SIZE = 1200;

const getMomentPreview = async (
  previewBackgroundUrl: string
): Promise<ImageMetadata | null> => {
  try {
    const response = await fetchUriWithRetries(previewBackgroundUrl);
    const buffer = Buffer.from(await response.arrayBuffer());
    const meta = imageMeta(new Uint8Array(buffer));
    const orientation = meta.orientation || 1;
    const originalWidth = meta.width || 0;
    const originalHeight = meta.height || 1;

    const pngBuffer = await sharp(await prepareImageBufferForSharp(buffer))
      .resize(MAX_PREVIEW_SIZE, MAX_PREVIEW_SIZE, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();

    return {
      orientation,
      originalWidth,
      originalHeight,
      shouldRotate: orientation === 6 || orientation === 8,
      previewUrl: `data:image/png;base64,${pngBuffer.toString('base64')}`,
    };
  } catch (error) {
    console.error('getMomentPreview failed', error);
    return null;
  }
};

export default getMomentPreview;
