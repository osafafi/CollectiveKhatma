import { describe, expect, it } from 'vitest';
import { personAvatar, personInitials, splitNameEmoji } from '@/domain/personAppearance';

describe('person appearance', () => {
  it('derives the first letter of every word when no emoji is selected', () => {
    expect(personInitials('  Amina Noor Ali  ')).toBe('ANA');
    expect(personInitials('أمينة نور')).toBe('أن');
    expect(personAvatar({ name: 'Amina Noor' })).toBe('AN');
  });

  it('prefers a selected emoji over initials', () => {
    expect(personAvatar({ name: 'Amina Noor', emoji: ' 🌷 ' })).toBe('🌷');
  });
});

describe('splitNameEmoji', () => {
  it('leaves a plain name alone', () => {
    expect(splitNameEmoji('  نور  الهدى ')).toEqual({ name: 'نور الهدى' });
    expect(splitNameEmoji('Amina 2')).toEqual({ name: 'Amina 2' });
  });

  it('moves a picture out of the name, wherever it sits', () => {
    expect(splitNameEmoji('عبد اللطيف 🪷')).toEqual({ name: 'عبد اللطيف', emoji: '🪷' });
    expect(splitNameEmoji('🌸مريم')).toEqual({ name: 'مريم', emoji: '🌸' });
    expect(splitNameEmoji('أم 🌙 أحمد')).toEqual({ name: 'أم أحمد', emoji: '🌙' });
  });

  it('keeps a joined or toned emoji whole, and offers only the first', () => {
    expect(splitNameEmoji('سارة 👩‍👧 ⭐️')).toEqual({ name: 'سارة', emoji: '👩‍👧' });
    expect(splitNameEmoji('ليلى 🤲🏽')).toEqual({ name: 'ليلى', emoji: '🤲🏽' });
    expect(splitNameEmoji('فاطمة ❤️')).toEqual({ name: 'فاطمة', emoji: '❤️' });
    expect(splitNameEmoji('هدى 🇱🇧')).toEqual({ name: 'هدى', emoji: '🇱🇧' });
    expect(splitNameEmoji('سلمى 1️⃣')).toEqual({ name: 'سلمى', emoji: '1️⃣' });
  });

  it('answers an empty name for a name made only of pictures', () => {
    expect(splitNameEmoji('🌿🌿')).toEqual({ name: '', emoji: '🌿' });
  });
});
