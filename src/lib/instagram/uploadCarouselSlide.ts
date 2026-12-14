import getBlob from '@/lib/getBlob';
import uploadFileToSupabase from '@/lib/supabase/storage/uploadFileToSupabase';
import type { CarouselItem } from '@/types/carousel';

export type CarouselSlide = {
  type?: string;
  displayUrl?: string;
  videoUrl?: string;
};

const urlToFile = async (url: string, name: string): Promise<File> => {
  const { blob, type } = await getBlob(url);
  return new File([blob], name, {
    type: type || 'application/octet-stream',
  });
};

/** Image slides: preview === url. Video slides: url is video, preview is poster. */
const uploadCarouselSlide = async (
  slide: CarouselSlide
): Promise<CarouselItem> => {
  if (!slide.displayUrl) {
    throw new Error('Carousel slide is missing displayUrl');
  }

  const previewFile = await urlToFile(slide.displayUrl, 'preview');
  const previewUrl = await uploadFileToSupabase(previewFile);

  if (!slide.videoUrl) {
    return { type: previewFile.type, url: previewUrl, preview: previewUrl };
  }

  const mediaFile = await urlToFile(slide.videoUrl, 'media');
  const mediaUrl = await uploadFileToSupabase(mediaFile);
  return { type: mediaFile.type, url: mediaUrl, preview: previewUrl };
};

export default uploadCarouselSlide;
