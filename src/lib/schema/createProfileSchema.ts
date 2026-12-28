import { z } from 'zod';
import handleSchema from '@/lib/schema/handleSchema';
import avatarSchema from '@/lib/schema/avatarSchema';

const createProfileSchema = z.object({
  username: z
    .string()
    .optional()
    .transform((val) => (val === '' ? null : val)),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .transform((val) => val || null)
    .pipe(handleSchema.nullable())
    .optional(),
  bio: z.string().optional(),
  instagram: z.string().optional(),
  x: z.string().optional(),
  telegram: z.string().optional(),
  avatar: z
    .string()
    .trim()
    .transform((val) => val || null)
    .pipe(avatarSchema.nullable())
    .optional(),
});

export default createProfileSchema;
