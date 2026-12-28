import { sleep } from 'workflow';
import { start } from 'workflow/api';
import { Address } from 'viem';
import downloadAndUploadStep from './steps/downloadAndUploadStep';
import replaceArtistAvatarStep from './steps/replaceArtistAvatarStep';
import deleteSupabaseFilesStep from './steps/deleteSupabaseFilesStep';

export interface MigrateAvatarToArweavePayload {
  artistId: string;
  artistAddress: Address;
  avatarUrl: string;
}

async function migrateAvatarToArweave(p: MigrateAvatarToArweavePayload) {
  'use workflow';

  const { artistId, artistAddress, avatarUrl } = p;
  const { arweave_uri } = await downloadAndUploadStep(avatarUrl, artistAddress);
  await replaceArtistAvatarStep(artistId, avatarUrl, arweave_uri);
  await sleep('5 minutes');
  await deleteSupabaseFilesStep([avatarUrl]);

  return { success: true, artistId, avatar: arweave_uri };
}

export default (payload: MigrateAvatarToArweavePayload): void => {
  start(migrateAvatarToArweave, [payload]).catch((e) =>
    console.error('migrateAvatarToArweave workflow start failed', e)
  );
};
