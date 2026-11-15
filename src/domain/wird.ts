import type { Khatma, WirdCompletion } from './types';

/** Legacy documents have no kind and remain ordinary khatmas. */
export function isWird(series: Pick<Khatma, 'kind'>): boolean {
  return series.kind === 'wird';
}

export function isKhatma(series: Pick<Khatma, 'kind'>): boolean {
  return !isWird(series);
}

/** Local-calendar date used by the daily Wird availability contract. */
export function localDateIso(date: Date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** UTC midnight used to compare date-only keys without shifting their calendar day. */
export function parseCalendarDate(value: string): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) {
    return undefined;
  }
  return parsed;
}

export function wirdCompletedOn(
  completions: readonly WirdCompletion[],
  memberId: string,
  date: string,
): boolean {
  return completions.some(
    (completion) => completion.memberId === memberId && completion.date === date,
  );
}

export function memberBelongsToWird(
  wird: Pick<Khatma, 'memberIds' | 'pastMemberIds'>,
  memberId: string,
): boolean {
  return (
    wird.memberIds.includes(memberId) || wird.pastMemberIds?.includes(memberId) === true
  );
}
