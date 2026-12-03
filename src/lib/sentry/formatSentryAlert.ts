import formatWalletIdentity from '@/lib/wallets/formatWalletIdentity';
import type { SentryEvent, SentryStackFrame } from './types';

const TELEGRAM_MAX_LENGTH = 4000;

const LEVEL_ICON: Record<string, string> = {
  fatal: '💀',
  error: '🚨',
  warning: '⚠️',
};

const getTopFrame = (frames: SentryStackFrame[] = []) =>
  [...frames].reverse().find((f) => f.in_app) ?? frames[frames.length - 1];

const formatFrame = (frame?: SentryStackFrame) => {
  if (!frame) return undefined;
  const file = frame.filename || frame.abs_path;
  if (!file) return undefined;
  const line = frame.lineno ? `:${frame.lineno}` : '';
  const fn = frame.function ? ` in ${frame.function}` : '';
  return `${file}${line}${fn}`;
};

const formatBytes = (bytes: unknown) =>
  typeof bytes === 'number'
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : undefined;

const formatTimestamp = (timestamp?: number) =>
  timestamp
    ? new Date(timestamp * 1000)
        .toISOString()
        .replace('T', ' ')
        .replace(/\.\d{3}Z$/, ' UTC')
    : undefined;

const joinDefined = (parts: (string | undefined)[], separator = ' · ') =>
  parts.filter(Boolean).join(separator) || undefined;

const formatSentryAlert = (event: SentryEvent, triggeredRule?: string) => {
  const tags = Object.fromEntries(event.tags ?? []);
  const exception = event.exception?.values?.at(-1);
  const upload = event.contexts?.upload;
  const level = event.level ?? tags.level ?? 'error';
  const wallet = tags.wallet;
  const username =
    tags.username && tags.username !== 'none' ? tags.username : undefined;

  const rows: [string, string | undefined][] = [
    [
      'level',
      joinDefined([
        level,
        exception?.mechanism?.handled === false ? 'unhandled' : undefined,
      ]),
    ],
    [
      'error',
      exception
        ? joinDefined(
            [exception.type ?? undefined, exception.value ?? undefined],
            ': '
          )
        : undefined,
    ],
    ['at', formatFrame(getTopFrame(exception?.stacktrace?.frames ?? []))],
    ['where', event.culprit || tags.transaction],
    [
      'request',
      event.request?.url
        ? joinDefined(
            [event.request.method ?? undefined, event.request.url],
            ' '
          )
        : undefined,
    ],
    ['page', event.request?.url ? undefined : tags.url],
    ['user', wallet ? formatWalletIdentity(wallet, username) : username],
    ['wallet', wallet],
    [
      'area',
      joinDefined([
        tags.area,
        tags.flow && `flow: ${tags.flow}`,
        tags.mime_type && `mime: ${tags.mime_type}`,
      ]),
    ],
    [
      'upload',
      upload
        ? joinDefined([
            formatBytes(upload.fileSize),
            typeof upload.online === 'boolean'
              ? `online: ${upload.online}`
              : undefined,
          ])
        : undefined,
    ],
    ['client', joinDefined([tags.browser, tags.os, tags.device])],
    ['runtime', tags.runtime],
    ['release', event.release ?? tags.release],
    ['rule', triggeredRule],
    ['when', formatTimestamp(event.timestamp)],
    ['link', event.web_url],
  ];

  const app = tags.app ?? 'unknown';
  const environment = event.environment ?? tags.environment ?? 'unknown';
  const header = `${LEVEL_ICON[level] ?? 'ℹ️'} SENTRY ALERT — ${app} · ${environment}`;
  const title = event.title || event.message || 'Untitled issue';
  const body = rows
    .filter(([, value]) => value)
    .map(([key, value]) => `${key.padEnd(8)} : ${value}`)
    .join('\n');

  const text = `${header}\n\n${title}\n\n${body}`;
  return text.length > TELEGRAM_MAX_LENGTH
    ? `${text.slice(0, TELEGRAM_MAX_LENGTH - 1)}…`
    : text;
};

export default formatSentryAlert;
