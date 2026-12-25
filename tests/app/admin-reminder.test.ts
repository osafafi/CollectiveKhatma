import { expect, it } from 'vitest';
import { buildReminder } from '@/app/admin/home/reminder';
import { strings } from '@/content/strings.ar';
it('formats exact ranges and rounds and omits empty groups', () => {
  const groups = [
    { title: 'A', pending: [{ memberId: 'Sara', round: 12, pages: [6, 2, 4, 3, 4] }] },
    { title: 'B', pending: [] },
  ];
  expect(buildReminder(groups, new Map())).toBe(
    strings.admin.reminderIntro + '\n\nA\n• Sara — الجولة 12 · ص 2–4، 6',
  );
  expect(buildReminder([], new Map())).toBe('');
});
