import { describe, expect, it } from 'vitest';
import extractInstagramUrl from '../extractInstagramUrl';

describe('extractInstagramUrl', () => {
  it('extracts /p/ /reel/ and /tv/ urls', () => {
    expect(
      extractInstagramUrl('see https://www.instagram.com/p/AbC123/')
    ).toBe('https://www.instagram.com/p/AbC123/');
    expect(extractInstagramUrl('https://instagram.com/reel/xyz')).toBe(
      'https://instagram.com/reel/xyz'
    );
    expect(extractInstagramUrl('https://m.instagram.com/tv/clip1/')).toBe(
      'https://m.instagram.com/tv/clip1/'
    );
  });

  it('strips trailing punctuation from chat paste', () => {
    expect(
      extractInstagramUrl('(https://www.instagram.com/reel/xyz/).')
    ).toBe('https://www.instagram.com/reel/xyz/');
  });

  it('returns null when no instagram post url is present', () => {
    expect(extractInstagramUrl('https://instagram.com/artist')).toBeNull();
    expect(extractInstagramUrl('hello')).toBeNull();
  });
});
