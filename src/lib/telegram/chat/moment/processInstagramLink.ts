import type { Thread } from 'chat';
import type { TelegramThreadState } from '@/lib/telegram/chat/telegramThreadState';
import type { ArtistContext } from '@/types/artist';
import { TELEGRAM_INSTAGRAM_FETCH_FAILED_MESSAGE } from '@/lib/telegram/chat/consts';
import createMomentFromInstagramLink from './createMomentFromInstagramLink';
import sendReadyMessage from '@/lib/telegram/chat/messaging/sendReadyMessage';
import sendArtistCollage from '@/lib/telegram/chat/messaging/sendArtistCollage';
import clearSelectedCollectionAddress from '@/lib/telegram/chat/collection/clearSelectedCollectionAddress';
import getCollectionAddress from '@/lib/telegram/chat/collection/getCollectionAddress';
import postMomentPending from './postMomentPending';

const processInstagramLink = async (
  thread: Thread<TelegramThreadState>,
  instagramUrl: string,
  artist: ArtistContext | null
): Promise<void> => {
  if (!artist) return;
  const { collectionAddress, explicitSelection } = await getCollectionAddress(
    thread,
    artist
  );
  await postMomentPending(thread);
  await thread.startTyping();
  try {
    const { contractAddress, tokenId } = await createMomentFromInstagramLink(
      instagramUrl,
      artist,
      collectionAddress ?? undefined
    );
    if (explicitSelection) {
      await clearSelectedCollectionAddress(thread);
    }
    await sendReadyMessage(thread, contractAddress, tokenId);
    await sendArtistCollage(thread, artist.primaryWallet);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('Failed to fetch Instagram details')) {
      await thread.post(TELEGRAM_INSTAGRAM_FETCH_FAILED_MESSAGE);
      return;
    }
    throw error;
  }
};

export default processInstagramLink;
