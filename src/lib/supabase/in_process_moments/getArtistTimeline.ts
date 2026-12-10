import { supabase } from '@/lib/supabase/client';
import type {
  GetArtistTimelineParams,
  GetArtistTimelineResponse,
} from '@/types/moment';

const getArtistTimeline = async ({
  artist,
  type = null,
  limit = 100,
  page = 1,
  chainId,
  hidden = false,
  mime,
  period,
  channel,
  curated = false,
  protocol,
  sort,
  from,
  to,
}: GetArtistTimelineParams): Promise<{
  data: GetArtistTimelineResponse | null;
  error: Error | null;
}> => {
  const { data, error } = await supabase.rpc('get_artist_timeline', {
    p_artist: artist,
    p_type: type ?? undefined,
    p_limit: limit,
    p_page: page,
    p_chainid: chainId as number | undefined,
    p_hidden: hidden,
    p_mime: mime,
    p_period: period,
    p_channel: channel,
    p_curated: curated,
    p_protocol: protocol,
    p_sort: sort,
    p_from: from,
    p_to: to,
  });

  if (error) {
    return { data: null, error };
  }

  return {
    data: data as unknown as GetArtistTimelineResponse,
    error: null,
  };
};

export default getArtistTimeline;
