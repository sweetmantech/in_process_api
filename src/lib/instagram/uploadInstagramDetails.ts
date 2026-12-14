import getBlob from '@/lib/getBlob';
import getInstagramDetail from '@/lib/link/getInstagramDetail';
import uploadFileToSupabase from '@/lib/supabase/storage/uploadFileToSupabase';
import uploadJsonToSupabase from '@/lib/supabase/storage/uploadJsonToSupabase';
import { INSTAGRAM_CAROUSEL_MIME } from '@/types/carousel';
import uploadCarouselSlide from './uploadCarouselSlide';

export type InstagramDetailsContent = {
  image: string;
  mime: string;
  uri: string;
  title: string;
  description: string;
  externalUrl: string;
};

/**
 * Server-side port of web `uploadInstagramMedia`: one Apify-backed preview,
 * then re-host media to Supabase. Not wired to Telegram yet (PR1).
 *
 * - Carousel: every slide → carousel JSON (INSTAGRAM_CAROUSEL_MIME)
 * - Single video/Reel: prefer `videoUrl`, poster as `image`
 * - Single image: that file as both image and content uri
 */
const uploadInstagramDetails = async (
  postUrl: string
): Promise<InstagramDetailsContent | null> => {
  const detail = await getInstagramDetail(postUrl);
  if (!detail) return null;

  const title = detail.title || 'Instagram post';
  const description = detail.description || '';
  const externalUrl = detail.url || postUrl;

  if (detail.carouselItems?.length) {
    const items = await Promise.all(
      detail.carouselItems.map(uploadCarouselSlide)
    );
    const uri = await uploadJsonToSupabase(items);
    return {
      image: items[0]!.preview,
      mime: INSTAGRAM_CAROUSEL_MIME,
      uri,
      title,
      description,
      externalUrl,
    };
  }

  const posterUrl = detail.images?.[0];
  if (!posterUrl) return null;

  if (detail.videoUrl) {
    const [{ blob: posterBlob, type: posterType }, { blob: videoBlob, type: videoType }] =
      await Promise.all([getBlob(posterUrl), getBlob(detail.videoUrl)]);

    const posterFile = new File([posterBlob], 'poster', {
      type: posterType || 'image/jpeg',
    });
    const videoFile = new File([videoBlob], 'video', {
      type: videoType || 'video/mp4',
    });

    const [image, uri] = await Promise.all([
      uploadFileToSupabase(posterFile),
      uploadFileToSupabase(videoFile),
    ]);

    return {
      image,
      mime: videoFile.type,
      uri,
      title,
      description,
      externalUrl,
    };
  }

  const { blob, type } = await getBlob(posterUrl);
  const file = new File([blob], 'media', {
    type: type || 'image/jpeg',
  });
  const uri = await uploadFileToSupabase(file);

  return {
    image: uri,
    mime: file.type,
    uri,
    title,
    description,
    externalUrl,
  };
};

export default uploadInstagramDetails;
