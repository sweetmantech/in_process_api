import replaceArtistAvatarUrl from '@/lib/supabase/in_process_artists/replaceArtistAvatarUrl';

export default async function replaceArtistAvatarStep(
  artistId: string,
  fromUrl: string,
  toUrl: string
): Promise<void> {
  'use step';
  const { error } = await replaceArtistAvatarUrl(artistId, fromUrl, toUrl);
  if (error) throw error;
}
