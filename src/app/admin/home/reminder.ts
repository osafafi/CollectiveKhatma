import { strings } from '@/content/strings.ar';
import { formatPageRanges, toWesternDigits } from '@/content/quran/symbols';
import type { RoundReaderRecord } from '@/domain/progress';
import type { Person } from '@/domain/types';

export interface ReminderGroup {
  title: string;
  pending: readonly RoundReaderRecord[];
}

export function buildReminder(
  groups: readonly ReminderGroup[],
  people: ReadonlyMap<string, Person>,
) {
  const sections = groups
    .filter((group) => group.pending.length)
    .map(({ title, pending }) => {
      const lines = pending.map((record) =>
        strings.admin.reminderLine
          .replace('{round}', toWesternDigits(record.round))
          .replace('{pages}', formatPageRanges(record.pages))
          .replace('{name}', () => people.get(record.memberId)?.name ?? record.memberId),
      );
      return [title, ...lines].join('\n');
    });
  return sections.length ? [strings.admin.reminderIntro, ...sections].join('\n\n') : '';
}
