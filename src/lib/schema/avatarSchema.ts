import { z } from 'zod';

const AR_URI_REGEX = /^ar:\/\/[A-Za-z0-9_-]{43}$/;

const avatarSchema = z.string().regex(AR_URI_REGEX, {
  message: 'Avatar must be an Arweave URI (ar://...)',
});

export default avatarSchema;
