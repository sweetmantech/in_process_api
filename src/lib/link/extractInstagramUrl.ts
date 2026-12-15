/** Public Instagram post / Reel / IGTV URLs (www and m. hosts). */
export const INSTAGRAM_URL_REGEX =
  /https?:\/\/(?:www\.|m\.)?instagram\.com\/(?:p|reel|tv)\/[\w-]+\/?[^\s]*/i;

const extractInstagramUrl = (text: string): string | null => {
  const match = text.match(INSTAGRAM_URL_REGEX)?.[0];
  if (!match) return null;
  // Strip trailing punctuation that often rides along in chat paste.
  return match.replace(/[),.!?;:]+$/g, '');
};

export default extractInstagramUrl;
