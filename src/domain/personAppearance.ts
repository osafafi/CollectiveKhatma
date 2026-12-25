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
 * Written as alternatives, not one character class: joiners and modifiers
 * inside a class read as a single glued character.
 */
const PICTURE_SOURCE = [
  String.raw`[0-9#*]\u{FE0F}?\u{20E3}`,
  String.raw`\p{Extended_Pictographic}`,
  String.raw`\p{Emoji_Modifier}`,
  String.raw`\p{Regional_Indicator}`,
  String.raw`\u{FE0F}`,
  String.raw`\u{200D}`,
  String.raw`\u{20E3}`,
].join('|');
const PICTURE = new RegExp(PICTURE_SOURCE, 'u');
const PICTURES = new RegExp(PICTURE_SOURCE, 'gu');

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
