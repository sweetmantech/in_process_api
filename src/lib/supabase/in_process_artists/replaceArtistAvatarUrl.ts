import { supabase } from '@/lib/supabase/client';

const replaceArtistAvatarUrl = async (
  artistId: string,
  fromUrl: string,
  toUrl: string
) => {
  return supabase
    .from('in_process_artists')
    .update({ avatar_url: toUrl })
    .eq('id', artistId)
    .eq('avatar_url', fromUrl);
};

export default replaceArtistAvatarUrl;
