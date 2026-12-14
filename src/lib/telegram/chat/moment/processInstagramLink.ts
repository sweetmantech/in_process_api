import type { Thread } from 'chat';
import type { TelegramThreadState } from '@/lib/telegram/chat/telegramThreadState';
import type { ArtistContext } from '@/types/artist';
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
};

export default processInstagramLink;
