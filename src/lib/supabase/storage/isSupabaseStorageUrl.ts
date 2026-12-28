import { SUPABASE_STORAGE_BUCKET } from '@/lib/consts';

const isSupabaseStorageUrl = (url: string): boolean => {
  const prefix = `${process.env.SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
  return url.startsWith(prefix) && url.length > prefix.length;
};

export default isSupabaseStorageUrl;
