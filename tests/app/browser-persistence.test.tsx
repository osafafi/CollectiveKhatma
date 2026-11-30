import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  forgetAssignedReaderPage,
  readAssignedReaderPage,
  readAssignedReaderReadPages,
  rememberAssignedReaderPage,
  rememberAssignedReaderReadPages,
  useDu3aAcknowledgement,
  useLastReadPage,
  useQariPreference,
  useReadingScale,
  useVerseOverlapPreferences,
  useRememberedMemberId,
  useRememberedRemainderAssigneeId,
  useThemeMode,
} from '@/app/persistence';

describe('React browser-persistence hooks', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.readingScale;
  });

  afterEach(() => vi.restoreAllMocks());

  it('loads, updates, and clears the remembered member identity', () => {
    localStorage.setItem('khatma.memberId', 'member-1');
    const { result } = renderHook(() => useRememberedMemberId());

    expect(result.current[0]).toBe('member-1');

    act(() => result.current[1]('member-2'));
    expect(result.current[0]).toBe('member-2');
    expect(localStorage.getItem('khatma.memberId')).toBe('member-2');

    act(() => result.current[1](null));
    expect(result.current[0]).toBeNull();
    expect(localStorage.getItem('khatma.memberId')).toBeNull();
  });

  it('defaults and remembers the admin remainder assignee', () => {
    const first = renderHook(() => useRememberedRemainderAssigneeId('admin'));
    expect(first.result.current[0]).toBe('admin');
    act(() => first.result.current[1]('reader'));
    expect(localStorage.getItem('khatma.admin.remainderAssigneeId')).toBe('reader');
    first.unmount();

    const resumed = renderHook(() => useRememberedRemainderAssigneeId('admin'));
    expect(resumed.result.current[0]).toBe('reader');
  });

  it('defaults the recitation voice, remembers a choice, and drops unknown ids', () => {
    const first = renderHook(() => useQariPreference());
    expect(first.result.current[0]).toBe('alafasy');
    act(() => first.result.current[1]('husary'));
    expect(first.result.current[0]).toBe('husary');
    expect(localStorage.getItem('khatma.qari')).toBe('husary');
    first.unmount();

    expect(renderHook(() => useQariPreference()).result.current[0]).toBe('husary');

    localStorage.setItem('khatma.qari', 'retired-voice');
    expect(renderHook(() => useQariPreference()).result.current[0]).toBe('alafasy');
  });

  it('remembers a tuned overlap per voice and ignores anything malformed', () => {
    const first = renderHook(() => useVerseOverlapPreferences());
    expect(first.result.current[0]).toEqual({});
    act(() => first.result.current[1]('husary', 410));
    expect(first.result.current[0]).toEqual({ husary: 400 });
    first.unmount();

    expect(JSON.parse(localStorage.getItem('khatma.verseOverlap')!)).toEqual({
      husary: 400,
    });
    expect(renderHook(() => useVerseOverlapPreferences()).result.current[0]).toEqual({
      husary: 400,
    });

    localStorage.setItem(
      'khatma.verseOverlap',
      JSON.stringify({ alafasy: 9000, retired: 100, husary: 'loud' }),
    );
    expect(renderHook(() => useVerseOverlapPreferences()).result.current[0]).toEqual({
      alafasy: 600,
    });

    localStorage.setItem('khatma.verseOverlap', '{not json');
    expect(renderHook(() => useVerseOverlapPreferences()).result.current[0]).toEqual({});
  });

  it('falls back from an invalid reading scale, then applies and persists updates', () => {
    localStorage.setItem('khatma.readingScale', '6');
    const { result } = renderHook(() => useReadingScale());

    expect(result.current[0]).toBe(3);
    expect(document.documentElement).toHaveAttribute('data-reading-scale', '3');
    expect(localStorage.getItem('khatma.readingScale')).toBe('3');

    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    expect(document.documentElement).toHaveAttribute('data-reading-scale', '5');
    expect(localStorage.getItem('khatma.readingScale')).toBe('5');
  });

  it('resumes only valid Quran pages and persists browse navigation', () => {
    localStorage.setItem('khatma.lastReadPage', '604');
    const valid = renderHook(() => useLastReadPage());

    expect(valid.result.current[0]).toBe(604);
    act(() => valid.result.current[1](20));
    expect(valid.result.current[0]).toBe(20);
    expect(localStorage.getItem('khatma.lastReadPage')).toBe('20');
    valid.unmount();

    localStorage.setItem('khatma.lastReadPage', '20.5');
    const invalid = renderHook(() => useLastReadPage());
    expect(invalid.result.current[0]).toBe(1);
  });

  it('remembers the assigned-reader page per khatma and member until forgotten', () => {
    expect(readAssignedReaderPage('khatma-1', 'member-1')).toBeNull();

    rememberAssignedReaderPage('khatma-1', 'member-1', 12);
    rememberAssignedReaderPage('khatma-2', 'member-1', 300);
    rememberAssignedReaderPage('khatma-1', 'member-2', 40);
    expect(localStorage.getItem('khatma.assignedReaderPage.khatma-1.member-1')).toBe(
      '12',
    );
    expect(readAssignedReaderPage('khatma-1', 'member-1')).toBe(12);
    expect(readAssignedReaderPage('khatma-2', 'member-1')).toBe(300);
    expect(readAssignedReaderPage('khatma-1', 'member-2')).toBe(40);

    // Out-of-range pages are never written; junk stored values read as nothing.
    rememberAssignedReaderPage('khatma-1', 'member-1', 605);
    expect(readAssignedReaderPage('khatma-1', 'member-1')).toBe(12);
    localStorage.setItem('khatma.assignedReaderPage.khatma-2.member-1', '3.5');
    expect(readAssignedReaderPage('khatma-2', 'member-1')).toBeNull();

    forgetAssignedReaderPage('khatma-1', 'member-1');
    expect(readAssignedReaderPage('khatma-1', 'member-1')).toBeNull();
    expect(readAssignedReaderPage('khatma-1', 'member-2')).toBe(40);
  });

  it('remembers the pages turned past beside the page, and forgets both together', () => {
    expect(readAssignedReaderReadPages('khatma-1', 'member-1')).toEqual([]);

    rememberAssignedReaderPage('khatma-1', 'member-1', 12);
    rememberAssignedReaderReadPages('khatma-1', 'member-1', [10, 11, 605]);
    rememberAssignedReaderReadPages('khatma-1', 'member-2', [40]);
    expect(localStorage.getItem('khatma.assignedReaderRead.khatma-1.member-1')).toBe(
      '[10,11]',
    );
    expect(readAssignedReaderReadPages('khatma-1', 'member-1')).toEqual([10, 11]);

    // Junk stored values read as nothing; an empty list leaves no key behind.
    localStorage.setItem('khatma.assignedReaderRead.khatma-2.member-1', '{oops');
    expect(readAssignedReaderReadPages('khatma-2', 'member-1')).toEqual([]);
    localStorage.setItem('khatma.assignedReaderRead.khatma-2.member-1', '[3, "4", 2.5]');
    expect(readAssignedReaderReadPages('khatma-2', 'member-1')).toEqual([3]);
    rememberAssignedReaderReadPages('khatma-2', 'member-1', []);
    expect(
      localStorage.getItem('khatma.assignedReaderRead.khatma-2.member-1'),
    ).toBeNull();

    forgetAssignedReaderPage('khatma-1', 'member-1');
    expect(readAssignedReaderPage('khatma-1', 'member-1')).toBeNull();
    expect(readAssignedReaderReadPages('khatma-1', 'member-1')).toEqual([]);
    expect(readAssignedReaderReadPages('khatma-1', 'member-2')).toEqual([40]);
  });

  it('defaults the theme mode to light, persists changes, and rejects junk values', () => {
    localStorage.setItem('khatma.themeMode', 'sepia');
    const { result } = renderHook(() => useThemeMode());

    expect(result.current[0]).toBe('light');

    act(() => result.current[1]('dark'));
    expect(result.current[0]).toBe('dark');
    expect(localStorage.getItem('khatma.themeMode')).toBe('dark');

    const resumed = renderHook(() => useThemeMode());
    expect(resumed.result.current[0]).toBe('dark');
  });

  it('uses the exact per-khatma acknowledgement key and only accepts value 1', () => {
    localStorage.setItem('khatma.du3aAck.khatma-1', 'true');
    const { result, rerender } = renderHook(
      ({ id }: { id: string }) => useDu3aAcknowledgement(id),
      { initialProps: { id: 'khatma-1' } },
    );

    expect(result.current[0]).toBe(false);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    expect(localStorage.getItem('khatma.du3aAck.khatma-1')).toBe('1');

    localStorage.setItem('khatma.du3aAck.khatma-2', '1');
    rerender({ id: 'khatma-2' });
    expect(result.current[0]).toBe(true);
  });

  it('keeps all four hooks usable when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    const { result } = renderHook(() => ({
      identity: useRememberedMemberId(),
      scale: useReadingScale(),
      page: useLastReadPage(),
      acknowledgement: useDu3aAcknowledgement('blocked-khatma'),
    }));

    expect(result.current.identity[0]).toBeNull();
    expect(result.current.scale[0]).toBe(3);
    expect(result.current.page[0]).toBe(1);
    expect(result.current.acknowledgement[0]).toBe(false);

    act(() => {
      result.current.identity[1]('member-offline');
      result.current.scale[1](4);
      result.current.page[1](100);
      result.current.acknowledgement[1]();
    });

    expect(result.current.identity[0]).toBe('member-offline');
    expect(result.current.scale[0]).toBe(4);
    expect(result.current.page[0]).toBe(100);
    expect(result.current.acknowledgement[0]).toBe(true);

    expect(() => rememberAssignedReaderPage('blocked-khatma', 'member', 7)).not.toThrow();
    expect(() => forgetAssignedReaderPage('blocked-khatma', 'member')).not.toThrow();
    expect(readAssignedReaderPage('blocked-khatma', 'member')).toBeNull();
    expect(() =>
      rememberAssignedReaderReadPages('blocked-khatma', 'member', [7]),
    ).not.toThrow();
    expect(readAssignedReaderReadPages('blocked-khatma', 'member')).toEqual([]);
  });
});
