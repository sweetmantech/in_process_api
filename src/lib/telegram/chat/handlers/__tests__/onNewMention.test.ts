import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Address } from 'viem';

vi.mock(
  '@/lib/supabase/account_notifications/upsertAccountNotification',
  () => ({
    default: vi.fn(),
  })
);
vi.mock('@/lib/telegram/parseTelegramChatId', () => ({ default: vi.fn() }));
vi.mock('../../commands/commandsHandler', () => ({ default: vi.fn() }));
vi.mock('@/lib/telegram/chat/moment/processMediaThread', () => ({
  default: vi.fn(),
}));
vi.mock(
  '@/lib/telegram/chat/attachment/resolveTelegramMediaAttachment',
  () => ({ default: vi.fn() })
);
vi.mock('@/lib/telegram/chat/moment/processYoutubeLink', () => ({
  default: vi.fn(),
}));
vi.mock('@/lib/telegram/chat/moment/processInstagramLink', () => ({
  default: vi.fn(),
}));
vi.mock('@/lib/link/youtubeParser', () => ({ default: vi.fn() }));
vi.mock('@/lib/link/extractInstagramUrl', () => ({ default: vi.fn() }));
vi.mock('../../commands/connectHandler', () => ({ default: vi.fn() }));
vi.mock('../getArtistByTelegram', () => ({ default: vi.fn() }));
vi.mock('@/lib/telegram/chat/moment/promptTextPostConfirmation', () => ({
  default: vi.fn(),
}));

import upsertAccountNotification from '@/lib/supabase/account_notifications/upsertAccountNotification';
import parseTelegramChatId from '@/lib/telegram/parseTelegramChatId';
import commandsHandler from '../../commands/commandsHandler';
import processMediaThread from '@/lib/telegram/chat/moment/processMediaThread';
import resolveTelegramMediaAttachment from '@/lib/telegram/chat/attachment/resolveTelegramMediaAttachment';
import processYoutubeLink from '@/lib/telegram/chat/moment/processYoutubeLink';
import processInstagramLink from '@/lib/telegram/chat/moment/processInstagramLink';
import youtubeParser from '@/lib/link/youtubeParser';
import extractInstagramUrl from '@/lib/link/extractInstagramUrl';
import connectHandler from '../../commands/connectHandler';
import getArtistByTelegram from '../getArtistByTelegram';
import promptTextPostConfirmation from '@/lib/telegram/chat/moment/promptTextPostConfirmation';
import { TELEGRAM_MOMENT_HELP_MESSAGE } from '@/lib/telegram/chat/consts';
import { registerOnNewMention } from '../onNewMention';
import type { TelegramChatBot } from '@/lib/telegram/chat/bot';

const ARTIST_ADDRESS = '0xArtist' as Address;
const ARTIST_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const ARTIST = {
  artistId: ARTIST_ID,
  username: 'alice',
  primaryWallet: ARTIST_ADDRESS,
  wallets: [{ address: ARTIST_ADDRESS, type: 'external' as const }],
};
const CHANNEL_ID = 'telegram:1352384640';
const RAW_CHAT_ID = '1352384640';

const makeMessage = (overrides = {}) => ({
  author: { userName: 'testuser' },
  text: '',
  attachments: [],
  ...overrides,
});

const makeThread = () => ({
  post: vi.fn().mockResolvedValue(undefined),
  startTyping: vi.fn().mockResolvedValue(undefined),
  channelId: CHANNEL_ID,
  _stateAdapter: {
    get: vi.fn().mockResolvedValue(null),
    delete: vi.fn().mockResolvedValue(undefined),
  },
});

let capturedHandler: ((thread: any, message: any) => Promise<void>) | undefined;

const mockBot = {
  onNewMention: vi.fn((fn) => {
    capturedHandler = fn;
  }),
} as unknown as TelegramChatBot;

beforeEach(() => {
  vi.clearAllMocks();
  capturedHandler = undefined;
  vi.mocked(parseTelegramChatId).mockReturnValue(RAW_CHAT_ID);
  vi.mocked(getArtistByTelegram).mockResolvedValue(ARTIST as never);
  vi.mocked(upsertAccountNotification).mockResolvedValue({
    data: null,
    error: null,
  } as never);
  vi.mocked(commandsHandler).mockResolvedValue(false);
  vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue(undefined);
  vi.mocked(processMediaThread).mockResolvedValue(undefined);
  vi.mocked(processYoutubeLink).mockResolvedValue(undefined);
  vi.mocked(processInstagramLink).mockResolvedValue(undefined);
  vi.mocked(youtubeParser).mockReturnValue(false);
  vi.mocked(extractInstagramUrl).mockReturnValue(null);
  vi.mocked(connectHandler).mockResolvedValue(undefined);
  vi.mocked(promptTextPostConfirmation).mockResolvedValue(undefined);

  registerOnNewMention(mockBot);
});

describe('onNewMention', () => {
  it('returns early when telegramUsername is missing', async () => {
    const message = makeMessage({ author: { userName: undefined } });

    await capturedHandler!(makeThread(), message);

    expect(getArtistByTelegram).not.toHaveBeenCalled();
  });

  it('saves telegram_chat_id for known artist', async () => {
    await capturedHandler!(makeThread(), makeMessage({ text: 'hello' }));

    expect(upsertAccountNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        wallet: ARTIST_ADDRESS,
        telegram_chat_id: RAW_CHAT_ID,
      })
    );
  });

  it('does not save telegram_chat_id for unconnected telegram', async () => {
    vi.mocked(getArtistByTelegram).mockResolvedValue(null);

    await capturedHandler!(makeThread(), makeMessage());

    expect(upsertAccountNotification).not.toHaveBeenCalled();
  });

  it('delegates to connectHandler when telegram has no connected artist', async () => {
    vi.mocked(getArtistByTelegram).mockResolvedValue(null);
    const thread = makeThread();

    await capturedHandler!(thread, makeMessage({ text: 'me@example.com' }));

    expect(connectHandler).toHaveBeenCalledWith(
      'me@example.com',
      thread,
      'testuser'
    );
    expect(commandsHandler).not.toHaveBeenCalled();
  });

  it('delegates to commandsHandler and returns when handled', async () => {
    vi.mocked(commandsHandler).mockResolvedValue(true);

    await capturedHandler!(makeThread(), makeMessage({ text: '/remind' }));

    expect(processMediaThread).not.toHaveBeenCalled();
  });

  it('processes image attachment when present', async () => {
    const attachment = { type: 'image', mimeType: 'image/jpeg' };
    const message = makeMessage({ attachments: [attachment] });
    vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue({
      type: 'image',
      mimeType: 'image/jpeg',
    } as never);

    await capturedHandler!(makeThread(), message);

    expect(processMediaThread).toHaveBeenCalled();
  });

  it('processes an image sent as a Telegram document', async () => {
    const attachment = { type: 'file', mimeType: 'image/jpeg' };
    const message = makeMessage({ attachments: [attachment] });
    vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue({
      type: 'image',
      mimeType: 'image/jpeg',
    } as never);

    await capturedHandler!(makeThread(), message);

    expect(processMediaThread).toHaveBeenCalledWith(
      expect.anything(),
      message,
      expect.objectContaining({ type: 'image', mimeType: 'image/jpeg' }),
      '',
      ARTIST
    );
  });

  it('processes a video sent as a Telegram document', async () => {
    const attachment = { type: 'file', mimeType: 'video/mp4' };
    const message = makeMessage({ attachments: [attachment] });
    vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue({
      type: 'video',
      mimeType: 'video/mp4',
    } as never);

    await capturedHandler!(makeThread(), message);

    expect(processMediaThread).toHaveBeenCalledWith(
      expect.anything(),
      message,
      expect.objectContaining({ type: 'video', mimeType: 'video/mp4' }),
      '',
      ARTIST
    );
  });

  it('processes a .wav document as a music post', async () => {
    const attachment = { type: 'file', mimeType: 'audio/wav' };
    const message = makeMessage({
      text: 'my track',
      attachments: [attachment],
    });
    vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue({
      type: 'audio',
      mimeType: 'audio/wav',
    } as never);

    await capturedHandler!(makeThread(), message);

    expect(processMediaThread).toHaveBeenCalledWith(
      expect.anything(),
      message,
      expect.objectContaining({ type: 'audio', mimeType: 'audio/wav' }),
      'my track',
      ARTIST
    );
    expect(promptTextPostConfirmation).not.toHaveBeenCalled();
  });

  it('sniffs extensionless HEIC documents via resolveTelegramMediaAttachment', async () => {
    const attachment = {
      type: 'file',
      mimeType: 'application/octet-stream',
    };
    const message = makeMessage({ attachments: [attachment] });
    vi.mocked(resolveTelegramMediaAttachment).mockResolvedValue({
      type: 'image',
      mimeType: 'image/heic',
    } as never);

    await capturedHandler!(makeThread(), message);

    expect(resolveTelegramMediaAttachment).toHaveBeenCalledWith(
      message,
      attachment
    );
    expect(processMediaThread).toHaveBeenCalledWith(
      expect.anything(),
      message,
      expect.objectContaining({ type: 'image', mimeType: 'image/heic' }),
      '',
      ARTIST
    );
  });

  it('rejects a non-media document (e.g. PDF) with the fallback message', async () => {
    const attachment = { type: 'file', mimeType: 'application/pdf' };
    const thread = makeThread();
    const message = makeMessage({ attachments: [attachment] });

    await capturedHandler!(thread, message);

    expect(processMediaThread).not.toHaveBeenCalled();
    expect(promptTextPostConfirmation).not.toHaveBeenCalled();
    expect(thread.post).toHaveBeenCalledWith(TELEGRAM_MOMENT_HELP_MESSAGE);
  });

  it('prompts text-post confirmation for plain text without attachment', async () => {
    const thread = makeThread();

    await capturedHandler!(thread, makeMessage({ text: 'random text' }));

    expect(promptTextPostConfirmation).toHaveBeenCalledWith(
      thread,
      'random text'
    );
    expect(thread.post).not.toHaveBeenCalled();
  });

  it('posts help when there is no text and no usable attachment', async () => {
    const thread = makeThread();

    await capturedHandler!(thread, makeMessage({ text: '' }));

    expect(promptTextPostConfirmation).not.toHaveBeenCalled();
    expect(thread.post).toHaveBeenCalledWith(TELEGRAM_MOMENT_HELP_MESSAGE);
  });

  it('delegates a valid YouTube URL to processYoutubeLink', async () => {
    vi.mocked(youtubeParser).mockReturnValue('dQw4w9WgXcQ');
    const thread = makeThread();
    const yt = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

    await capturedHandler!(thread, makeMessage({ text: `listen ${yt}` }));

    expect(processYoutubeLink).toHaveBeenCalledWith(thread, yt, ARTIST);
    expect(promptTextPostConfirmation).not.toHaveBeenCalled();
  });

  it('delegates an Instagram URL to processInstagramLink', async () => {
    const ig = 'https://www.instagram.com/reel/xyz/';
    vi.mocked(extractInstagramUrl).mockReturnValue(ig);
    const thread = makeThread();

    await capturedHandler!(thread, makeMessage({ text: `check ${ig}` }));

    expect(processInstagramLink).toHaveBeenCalledWith(thread, ig, ARTIST);
    expect(promptTextPostConfirmation).not.toHaveBeenCalled();
  });
});
