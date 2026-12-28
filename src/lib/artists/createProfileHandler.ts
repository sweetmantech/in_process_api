import { NextResponse } from 'next/server';
import { upsertArtists } from '@/lib/supabase/in_process_artists/upsertArtists';
import invalidateTimelineCache from '@/lib/timeline/invalidateTimelineCache';
import isHandleTakenError from './isHandleTakenError';
import isSupabaseStorageUrl from '@/lib/supabase/storage/isSupabaseStorageUrl';
import migrateAvatarToArweave from '@/workflows/migrateAvatarToArweave';
import type { CreateProfileInput } from './validateCreateProfileBody';

const createProfileHandler = async ({
  artist,
  username,
  handle,
  bio,
  instagram,
  x,
  telegram,
  avatar,
}: CreateProfileInput) => {
  try {
    await upsertArtists({
      id: artist.artistId,
      username,
      handle,
      bio,
      instagram,
      x,
      telegram,
      avatar_url: avatar,
    });
  } catch (error) {
    if (isHandleTakenError(error)) {
      return NextResponse.json(
        { error: 'handle_taken', message: 'Handle is already taken' },
        { status: 409 }
      );
    }
    throw error;
  }
  if (avatar && isSupabaseStorageUrl(avatar)) {
    migrateAvatarToArweave({
      artistId: artist.artistId,
      artistAddress: artist.primaryWallet,
      avatarUrl: avatar,
    });
  }
  await invalidateTimelineCache();
  return NextResponse.json({ success: true });
};

export default createProfileHandler;
