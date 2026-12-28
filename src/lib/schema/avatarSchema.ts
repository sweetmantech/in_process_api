import { z } from 'zod';
import isSupabaseStorageUrl from '@/lib/supabase/storage/isSupabaseStorageUrl';

const avatarSchema = z.string().refine(isSupabaseStorageUrl, {
  message: 'Avatar must be an In Process storage URL',
});

export default avatarSchema;
