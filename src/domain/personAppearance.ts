import type { Person } from './types';

/** First letter of every word in a person's display name. */
export function personInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/u)
    .filter(Boolean)
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
}

/** The chosen emoji, or name initials when the person has not chosen one. */
export function personAvatar(person: Pick<Person, 'name' | 'emoji'>): string {
  return person.emoji?.trim() || personInitials(person.name);
}

/**
 * Anything that draws as a picture rather than as writing: emoji, the joiners
 * and selectors that glue them into one, skin tones, flag letters and keycaps.
 */
const PICTURE =
  /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]/u;
const PICTURES = new RegExp(PICTURE.source, 'gu');

/** Split text into what a reader sees as single characters. */
function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

/**
 * A display name is writing only. An emoji typed into the name belongs in the
 * person's `emoji` field instead, so the avatar is not drawn twice (once from
 * the name, once from the field). Returns the name without pictures, and the
 * first picture found in it, for a person who has no emoji of their own yet.
 */
export function splitNameEmoji(rawName: string): { name: string; emoji?: string } {
  const emoji = graphemes(rawName).find((part) => PICTURE.test(part));
  const name = rawName.replace(PICTURES, ' ').replace(/\s+/gu, ' ').trim();
  return emoji ? { name, emoji } : { name };
}
