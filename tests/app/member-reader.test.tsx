import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemberIdentityBoundary } from '@/app/member/MemberIdentityBoundary';
import { MemberExperience } from '@/app/member/MemberApp';
import {
  MAX_PAGE_EDGE_LINES,
  mushafSide,
  pageEdgeLines,
} from '@/app/member/reader/readerPaging';
import { writeOperations, type WriteOperations } from '@/app/operations';
import { DEFAULT_DU3A_TEXT, strings } from '@/content/strings.ar';
import type { QuranIndex, QuranPage, Surah } from '@/content/quran/types';
import type { Assignment, Khatma, Person, RoundChunk } from '@/domain/types';
import sajdaPage from '../../public/quran/pages/480.json';
import {
  renderWithAppProviders,
  type RenderWithAppProvidersOptions,
} from '../support/reactTestHarness';

// The reader fetches static Quran JSON at runtime; mock the loader so jsdom tests
// stay deterministic and offline.
const loader = vi.hoisted(() => ({
  getPage: vi.fn<(page: number) => Promise<QuranPage>>(),
  getSurahs: vi.fn<() => Promise<Surah[]>>(),
  getQuranIndex: vi.fn<() => Promise<QuranIndex>>(),
}));
vi.mock('@/content/quran/loader', () => loader);

const SURAHS: Surah[] = [
  {
    id: 1,
    name: 'الفاتحة',
    pageStart: 1,
    pageEnd: 1,
    versesCount: 7,
    bismillahPre: false,
    revelation: 'meccan',
  },
  {
    id: 2,
    name: 'البقرة',
    pageStart: 2,
    pageEnd: 49,
    versesCount: 286,
    bismillahPre: true,
    revelation: 'medinan',
  },
  {
    id: 3,
    name: 'آل عمران',
    pageStart: 50,
    pageEnd: 76,
    versesCount: 200,
    bismillahPre: true,
    revelation: 'medinan',
  },
];

const INDEX: QuranIndex = {
  totalPages: 604,
  surahToPages: { 1: [1, 1], 2: [2, 49], 3: [50, 76] },
  juzToPages: { 1: [1, 21], 2: [22, 41] },
};

const SURAH_STARTS: Record<number, number> = { 1: 1, 2: 2, 50: 3 };

function makePage(page: number): QuranPage {
  const surah = SURAH_STARTS[page] ?? 2;
  const ayah = SURAH_STARTS[page] ? 1 : 5;
  return {
    page,
    juz: 1,
    surahIds: [surah],
    ayat: [{ surah, ayah, text: `page-body-${page}` }],
  };
}

const amina: Person = {
  id: 'person-1',
  name: 'Amina',
  completedPages: [],
  pagesPerDay: 2,
  enabled: true,
  createdAt: 1,
};

function makeKhatma(id: string, overrides: Partial<Khatma> = {}): Khatma {
  return {
    id,
    seriesId: `series-${id}`,
    seriesName: `سلسلة ${id}`,
    seriesNumber: 1,
    totalPages: 604,
    scope: { kind: 'full' },
    memberIds: [amina.id],
    capacities: { [amina.id]: { pages: 2, surahs: 0, juz: 0 } },
    duaReciterId: amina.id,
    status: 'active',
    remainingPages: [30, 31, 32],
    roundCount: 1,
    createdAt: Date.UTC(2026, 6, 1),
    ...overrides,
  };
}

function makeAssignment(
  memberId: string,
  rounds: RoundChunk[] = [],
  doneByRound: Record<number, number> = {},
  missedStreak = 0,
): Assignment {
  return { memberId, rounds, doneByRound, missedStreak };
}

function round(roundNumber: number, pages: number[]): RoundChunk {
  return {
    round: roundNumber,
    date: '2026-07-14',
    pages,
    loosePages: [...pages],
    redistributedPages: [],
  };
}

function TestMemberExperience() {
  return (
    <MemberIdentityBoundary>
      <MemberExperience />
    </MemberIdentityBoundary>
  );
}

function renderMember(options: RenderWithAppProvidersOptions = {}) {
  localStorage.setItem('khatma.memberId', amina.id);
  return renderWithAppProviders(<TestMemberExperience />, options);
}

beforeEach(() => {
  localStorage.clear();
  loader.getSurahs.mockResolvedValue(SURAHS);
  loader.getQuranIndex.mockResolvedValue(INDEX);
  loader.getPage.mockImplementation((page: number) => Promise.resolve(makePage(page)));
});

describe('member screen transitions', () => {
  it.each(['/quran', '/khatma/k1/read'])(
    'keeps %s mounted through page turns',
    async (path) => {
      vi.stubGlobal('matchMedia', () => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }));
      try {
        const harness = renderMember({
          route: path + '/48',
          data: {
            roster: [amina],
            khatmas: [makeKhatma('k1')],
            assignments: { k1: [makeAssignment(amina.id, [round(1, [48, 49])])] },
          },
        });
        await screen.findByText(/page-body-48/);
        const main = screen.getByRole('main');
        const before = main.firstElementChild!;
        const animation = getComputedStyle(before).animation;
        expect(animation).toContain('screenEnter');
        await harness.user.click(screen.getByRole('button', { name: /التالية/ }));
        await screen.findByText(/page-body-49/);
        expect(window.location.hash).toBe('#' + path + '/49');
        expect(main.firstElementChild).toBe(before);
        expect(getComputedStyle(before).animation).toBe(animation);
        await harness.user.click(screen.getByRole('link', { name: strings.nav.khatmas }));
        await waitFor(() => expect(main.firstElementChild).not.toBe(before));
        expect(getComputedStyle(main.firstElementChild!).animation).toBe(animation);
        harness.unmount();
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );
});

describe('member browse reader', () => {
  it.each(['browse', 'assigned'])(
    'overlines the earlier phrase in the %s reader and preserves icons and text',
    async (mode) => {
      loader.getPage.mockResolvedValue(sajdaPage);
      const khatma = makeKhatma('k1');
      const { container } = renderMember({
        route: mode === 'browse' ? '/quran/480' : '/khatma/k1/read',
        data: {
          roster: [amina],
          khatmas: [khatma],
          assignments: { [khatma.id]: [makeAssignment(amina.id, [round(1, [480])])] },
        },
      });

      const phrase = await screen.findByText('وَٱسْجُدُوا۟ لِلَّهِ');
      expect(phrase).toHaveClass('sajda-overline');
      expect(container.querySelectorAll('.sajda-overline')).toHaveLength(1);
      expect(phrase.closest('p')?.textContent).toBe(
        sajdaPage.ayat.map((ayah) => `${ayah.text} ۝${ayah.ayah} `).join(''),
      );
      expect(phrase.textContent).not.toContain('۩');
      expect(phrase.closest('p')?.textContent).toContain('۩');
    },
  );

  it('resumes from the remembered page and renders the mushaf body', async () => {
    localStorage.setItem('khatma.lastReadPage', '5');
    renderMember({ route: '/quran', data: { roster: [amina] } });

    expect(
      screen.getByRole('heading', { name: strings.reader.browseTitle }),
    ).toBeVisible();
    expect(screen.getByText('صفحة 5 من 604')).toBeVisible();
    const surahLabel = await screen.findByRole('heading', {
      name: `${strings.reader.surahHeading} ${SURAHS[1]!.name} 2`,
    });
    expect(surahLabel).toBeVisible();
    expect(await screen.findByText(/page-body-5/)).toBeVisible();
    // Free browsing names the surah and the juz in its own bar, which stays
    // in view: the page's running head scrolls away with the page.
    expect(surahLabel.closest('[data-page-head]')).not.toHaveAttribute('data-sticky');
    expect(document.querySelector('[data-reader-header]')).toBeNull();
  });

  it('navigates pages, syncs the hash, and persists the last-read page', async () => {
    const harness = renderMember({ route: '/quran', data: { roster: [amina] } });

    expect(screen.getByText('صفحة 1 من 604')).toBeVisible();
    expect(
      await screen.findByRole('combobox', { name: strings.reader.surah }),
    ).toHaveTextContent(`1. ${SURAHS[0]!.name}`);
    expect(screen.getByRole('button', { name: /السابقة/ })).toBeDisabled();

    await harness.user.click(screen.getByRole('button', { name: /التالية/ }));

    expect(screen.getByText('صفحة 2 من 604')).toBeVisible();
    expect(window.location.hash).toBe('#/quran/2');
    expect(localStorage.getItem('khatma.lastReadPage')).toBe('2');
    expect(await screen.findByText(/page-body-2/)).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: strings.reader.surah }),
      ).toHaveTextContent(`2. ${SURAHS[1]!.name}`),
    );
  });

  it('updates the selected juz when navigation crosses a juz boundary', async () => {
    loader.getPage.mockImplementation((page: number) =>
      Promise.resolve({ ...makePage(page), juz: page >= 22 ? 2 : 1 }),
    );
    const harness = renderMember({ route: '/quran/21', data: { roster: [amina] } });

    expect(
      await screen.findByRole('combobox', { name: strings.reader.juz }),
    ).toHaveTextContent(`${strings.reader.juz} 1`);

    await harness.user.click(screen.getByRole('button', { name: /التالية/ }));

    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: strings.reader.juz }),
      ).toHaveTextContent(`${strings.reader.juz} 2`),
    );
  });

  it('places matched navigation actions in RTL book order', () => {
    renderMember({ route: '/quran/2', data: { roster: [amina] } });

    const previous = screen.getByRole('button', { name: /السابقة/ });
    const next = screen.getByRole('button', { name: /التالية/ });

    expect(previous).toBeEnabled();
    expect(next).toBeEnabled();
    expect(previous).toHaveClass('MuiButton-contained');
    expect(next).toHaveClass('MuiButton-contained');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(previous.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('disables the next control at the last page on a deep link', () => {
    renderMember({ route: '/quran/604', data: { roster: [amina] } });

    expect(screen.getByText('صفحة 604 من 604')).toBeVisible();
    expect(screen.getByRole('button', { name: /التالية/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /السابقة/ })).toBeEnabled();
  });

  it('jumps via the surah select and the page input', async () => {
    const harness = renderMember({ route: '/quran', data: { roster: [amina] } });

    await harness.user.click(
      screen.getByRole('combobox', { name: strings.reader.surah }),
    );
    await harness.user.click(await screen.findByRole('option', { name: /البقرة/ }));

    expect(window.location.hash).toBe('#/quran/2');
    expect(
      await screen.findByRole('heading', {
        name: `${strings.reader.surahHeading} ${SURAHS[1]!.name} 2`,
      }),
    ).toBeVisible();

    const input = screen.getByRole('spinbutton', { name: strings.reader.goToPage });
    await harness.user.clear(input);
    await harness.user.type(input, '3');
    await harness.user.tab();

    expect(window.location.hash).toBe('#/quran/3');
    expect(screen.getByText('صفحة 3 من 604')).toBeVisible();
  });

  it('shows the load error when a page body fails', async () => {
    loader.getPage.mockRejectedValue(new Error('offline'));
    renderMember({ route: '/quran/7', data: { roster: [amina] } });

    expect(await screen.findByText(strings.quran.loadError)).toBeVisible();
  });

  it('frames each page as its side of the open mushaf', async () => {
    const harness = renderMember({ route: '/quran/523', data: { roster: [amina] } });
    const frame = () => document.querySelector<HTMLElement>('[data-mushaf-side]')!;

    // Odd pages are right-hand pages; this late in the book the stack is thick.
    expect(await screen.findByText(/page-body-523/)).toBeVisible();
    expect(frame()).toHaveAttribute('data-mushaf-side', 'right');
    expect(frame()).toHaveAttribute('data-page-edge-lines', '5');
    expect(frame()).toContainElement(screen.getByText(/page-body-523/));
    // The edge is decoration: never announced, never in the way of a tap.
    expect(frame().querySelector('[data-page-edge]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(frame().querySelector('[data-page-edge]')).toHaveStyle({
      pointerEvents: 'none',
    });

    await harness.user.click(screen.getByRole('button', { name: /التالية/ }));

    expect(await screen.findByText(/page-body-524/)).toBeVisible();
    expect(frame()).toHaveAttribute('data-mushaf-side', 'left');
    expect(frame()).toHaveAttribute('data-page-edge-lines', '2');
  });
});

describe('mushaf page side', () => {
  it('puts odd pages on the right and even pages on the left', () => {
    expect(mushafSide(1)).toBe('right');
    expect(mushafSide(2)).toBe('left');
    expect(mushafSide(523)).toBe('right');
    expect(mushafSide(604)).toBe('left');
  });

  it('thickens the right stack and thins the left stack as the reading advances', () => {
    // Nothing is under page 1 yet and everything is under page 2.
    expect(pageEdgeLines(1)).toBe(1);
    expect(pageEdgeLines(2)).toBe(MAX_PAGE_EDGE_LINES);
    expect(pageEdgeLines(603)).toBe(MAX_PAGE_EDGE_LINES);
    expect(pageEdgeLines(604)).toBe(1);

    const rightPages = Array.from({ length: 302 }, (_, index) => index * 2 + 1);
    const leftPages = rightPages.map((page) => page + 1);
    const lines = (pages: number[]) => pages.map(pageEdgeLines);
    expect(lines(rightPages)).toEqual([...lines(rightPages)].sort((a, b) => a - b));
    expect(lines(leftPages)).toEqual([...lines(leftPages)].sort((a, b) => b - a));
    // The edge is what tells the two sides apart, so it never disappears.
    expect(Math.min(...lines(rightPages), ...lines(leftPages))).toBe(1);
  });
});

describe('member assigned reader', () => {
  it('reads the assigned chunk, navigates, and finishes the round', async () => {
    const khatma = makeKhatma('k1', { imageName: '1.jpeg' });
    const markRoundDone = vi
      .fn<WriteOperations['markRoundDone']>()
      .mockResolvedValue(undefined);
    const harness = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
        },
      },
      operations: { ...writeOperations, markRoundDone },
    });

    expect(
      screen.getByRole('heading', { name: strings.reader.assignedTitle }),
    ).toBeVisible();
    expect(screen.getByText(`${amina.name} A`)).toBeVisible();

    const pageCount = screen.getByText('3 صفحات');
    const khatmaTitle = screen.getByText('سلسلة k1 1');
    const khatmaArtwork = screen.getByRole('img', {
      name: strings.admin.seriesImageAlt,
    });
    expect(khatmaTitle.previousElementSibling).toBe(khatmaArtwork);
    expect(khatmaArtwork).toHaveAttribute('src', '/khatma-images/1.jpeg');
    expect(pageCount).toHaveStyle({ height: '40px' });
    expect(khatmaArtwork).toHaveStyle({ height: '40px' });
    const progressIndicator = await screen.findByText('1 من 3');
    expect(progressIndicator).toBeVisible();
    expect(progressIndicator.nextElementSibling).toHaveTextContent('صفحة 10');
    const surahLabel = await screen.findByRole('heading', {
      name: 'سورة البقرة 2',
    });
    expect(surahLabel).toBeVisible();
    // The running head pairs the surah with the page's juz, and the page
    // closes on its own number.
    const head = surahLabel.closest<HTMLElement>('[data-page-head]')!;
    expect(within(head).getByText(`${strings.reader.juz} 1`)).toBeVisible();
    expect(screen.getByRole('img', { name: `${strings.reader.page} 10` })).toBeVisible();
    expect(await screen.findByText(/page-body-10/)).toBeVisible();
    // The header stays in view while the page scrolls under it, and so does
    // the running head, which rests just below it.
    const header = screen
      .getByRole('heading', { name: strings.reader.assignedTitle })
      .closest<HTMLElement>('[data-reader-header]')!;
    expect(header).toHaveStyle({ position: 'sticky', top: '0px' });
    expect(document.documentElement.style.getPropertyValue('--reader-head')).toMatch(
      /^\d+px$/,
    );
    expect(head).toHaveAttribute('data-sticky');
    expect(head).toHaveStyle({ position: 'sticky' });

    await harness.user.click(screen.getByRole('button', { name: /التالية/ }));
    expect(screen.getByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();

    await harness.user.click(
      screen.getByRole('button', { name: strings.member.finishedToday }),
    );
    expect(markRoundDone).toHaveBeenCalledWith(
      khatma.id,
      amina.id,
      1,
      [khatma.id],
      expect.any(Number),
    );
    expect(
      screen.getByText((content) => content.includes(strings.member.doneToday)),
    ).toBeVisible();
    // Leaving the reader takes its header's height off the document.
    harness.unmount();
    expect(document.documentElement.style.getPropertyValue('--reader-head')).toBe('');
  });

  it('turns the page on a sideways swipe, as the printed mushaf turns', async () => {
    const khatma = makeKhatma('k1');
    renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11])])],
        },
      },
    });
    await screen.findByText(/page-body-10/);
    // Each turn mounts a fresh page, so the finger lands on the one shown now.
    const page = () => document.querySelector<HTMLElement>('[data-page-content]')!;
    const track = () => document.querySelector<HTMLElement>('[data-page-track]')!;
    const leaves = () =>
      [...document.querySelectorAll<HTMLElement>('[data-page-leaf]')].map(
        (leaf) =>
          `${leaf.dataset.pageLeaf}:${/page-body-(\d+)/.exec(leaf.textContent)?.[1]}`,
      );
    // A slow, steady finger: each event a tenth of a second after the last, so
    // a busy test machine can never make a short drag look like a flick.
    let clock = 0;
    const fire = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', x: number) => {
      const event = createEvent[type](page(), {
        pointerType: 'touch',
        pointerId: 1,
        isPrimary: true,
        clientX: x,
        clientY: 300,
      });
      Object.defineProperty(event, 'timeStamp', { value: (clock += 100) });
      fireEvent(page(), event);
    };
    const swipe = (from: number, to: number, lift = true) => {
      fire('pointerDown', from);
      fire('pointerMove', (from + to) / 2);
      fire('pointerMove', to);
      if (lift) fire('pointerUp', to);
    };

    // A finger on the page lays the next page beside it, out of reach of
    // screen readers and taps, ready to come in with the drag.
    expect(leaves()).toEqual(['current:10']);
    swipe(100, 160, false);
    await waitFor(() => expect(leaves()).toEqual(['current:10', 'next:11']));
    const peek = document.querySelector<HTMLElement>('[data-page-leaf="next"]')!;
    expect(peek).toHaveAttribute('aria-hidden', 'true');
    expect(peek).toHaveAttribute('inert');
    expect(track().style.transform).toBe('translate3d(60px, 0, 0)');
    fire('pointerUp', 160);
    expect(track().style.transform).toBe('');
    expect(screen.getByText('1 من 2')).toBeVisible();

    // The next page lies to the left: dragging the page rightward brings it in.
    swipe(100, 220);
    await waitFor(() => expect(page()).toHaveTextContent(/page-body-11/));
    expect(screen.getByText('2 من 2')).toBeVisible();
    expect(leaves()).toEqual(['current:11', 'prev:10']);
    // The drag already slid the page in: it must not slide in a second time.
    expect(page()).not.toHaveAttribute('data-page-turn');

    // No page after the last one: the page barely gives, then settles back.
    swipe(100, 220, false);
    expect(track().style.transform).toBe('translate3d(17px, 0, 0)');
    fire('pointerUp', 220);
    expect(track().style.transform).toBe('');
    expect(screen.getByText('2 من 2')).toBeVisible();

    // Going back from the right-hand page folds its outer edge. The real
    // frame clears the fold in the commit that installs the previewed page.
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    try {
      const frame = track().parentElement!;
      swipe(220, 100);
      expect(frame).toHaveAttribute('data-fold', 'prev');
      expect(frame.querySelector('[data-page-fold]')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      await waitFor(() => expect(page()).toHaveTextContent(/page-body-10/));
      expect(frame).not.toHaveAttribute('data-fold');
      expect(frame).not.toHaveAttribute('data-swiping');
      expect(frame.style.length).toBe(0);
      expect(track().style.length).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(page()).not.toHaveAttribute('data-page-turn');

    // The buttons still slide the page in from the side it lies on.
    fireEvent.click(screen.getByRole('button', { name: strings.reader.next }));
    await waitFor(() => expect(page()).toHaveTextContent(/page-body-11/));
    expect(page()).toHaveAttribute('data-page-turn', 'next');
  });

  it('opens the khatm du3a from the reader bar without finishing anything', async () => {
    const khatma = makeKhatma('k1');
    const markRoundDone = vi
      .fn<WriteOperations['markRoundDone']>()
      .mockResolvedValue(undefined);
    const harness = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        content: { du3aText: 'دعاء الختم من إعدادات المشرف' },
        khatmas: [khatma],
        assignments: { [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11])])] },
      },
      operations: { ...writeOperations, markRoundDone },
    });

    // It sits in the bar between the two page buttons, beside the indicator.
    const button = screen.getByRole('button', { name: strings.member.du3aHeading });
    const previous = screen.getByRole('button', { name: /السابقة/ });
    const next = screen.getByRole('button', { name: /التالية/ });
    expect(previous.compareDocumentPosition(button)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(button.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // A drawn icon, the same on every phone: no emoji and no text in the button.
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(button).toHaveTextContent(/^$/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await harness.user.click(button);

    const dialog = await screen.findByRole('dialog', {
      name: strings.member.du3aHeading,
    });
    expect(dialog).toHaveTextContent('دعاء الختم من إعدادات المشرف');
    // Plain reading text: it takes the size the member chose for the Quran.
    const duaText = document.getElementById('khatma-dua-text')!;
    expect(duaText).toHaveClass('quran-text');
    expect(duaText).not.toHaveClass('MuiTypography-root');

    // An admin edit reaches the open dialog; it is the live Settings text.
    harness.subscriptions.content.emit({ du3aText: 'نص معدّل' });
    await waitFor(() => expect(dialog).toHaveTextContent('نص معدّل'));

    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(markRoundDone).not.toHaveBeenCalled();
    expect(localStorage.getItem(`khatma.du3aAck.${khatma.id}`)).toBeNull();
    expect(screen.getByText('1 من 2')).toBeVisible();
  });

  it('falls back to the starter du3a and keeps the button out of free browsing', async () => {
    const khatma = makeKhatma('k1');
    const harness = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: { [khatma.id]: [makeAssignment(amina.id, [round(1, [10])])] },
      },
    });

    await harness.user.click(
      screen.getByRole('button', { name: strings.member.du3aHeading }),
    );
    expect(await screen.findByRole('dialog')).toHaveTextContent(DEFAULT_DU3A_TEXT);
    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await harness.user.click(screen.getByRole('link', { name: strings.nav.quran }));

    expect(
      await screen.findByRole('heading', { name: strings.reader.browseTitle }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: strings.member.du3aHeading }),
    ).not.toBeInTheDocument();
  });

  it('labels a two-surah page with the earliest surah on that page', async () => {
    const khatma = makeKhatma('k1');
    loader.getPage.mockResolvedValue({
      page: 49,
      juz: 3,
      surahIds: [2, 3],
      ayat: [
        { surah: 2, ayah: 286, text: 'end-of-baqarah' },
        { surah: 3, ayah: 1, text: 'start-of-al-imran' },
      ],
    });

    renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [49])])],
        },
      },
    });

    expect(await screen.findByRole('heading', { name: 'سورة البقرة 2' })).toBeVisible();
    expect(screen.getByText('سورة آل عمران')).toBeVisible();
  });

  it('keeps the open page across live ticks while it stays assigned, else opens the first page', async () => {
    const khatma = makeKhatma('k1');
    const harness = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
        },
      },
    });

    await harness.user.click(await screen.findByRole('button', { name: /التالية/ }));
    expect(screen.getByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();

    // An unrelated tick (same round, streak bumped) must not reset page or scroll.
    harness.subscriptions
      .assignment(khatma.id)
      .emit([makeAssignment(amina.id, [round(1, [10, 11, 12])], {}, 4)]);
    expect(screen.getByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();

    // Held rounds grow the page set; the page being read is still assigned.
    harness.subscriptions
      .assignment(khatma.id)
      .emit([makeAssignment(amina.id, [round(1, [10, 11, 12]), round(2, [13, 14])])]);
    expect(await screen.findByText('2 من 5')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();

    // A same-round redistribution replaces the page set and remounts at page one.
    harness.subscriptions
      .assignment(khatma.id)
      .emit([
        makeAssignment(amina.id, [
          { ...round(1, [10, 11, 12]), released: true },
          round(1, [20, 21]),
        ]),
      ]);
    expect(await screen.findByText('1 من 2')).toBeVisible();
    expect(screen.getByText('صفحة 20')).toBeVisible();

    // A new round remounts the reader fresh at its first page.
    harness.subscriptions
      .assignment(khatma.id)
      .emit([
        makeAssignment(
          amina.id,
          [
            { ...round(1, [10, 11, 12]), released: true },
            round(1, [20, 21]),
            round(2, [30, 31]),
          ],
          { 1: 100 },
        ),
      ]);
    expect(await screen.findByText('1 من 2')).toBeVisible();
    expect(screen.getByText('صفحة 30')).toBeVisible();
  });

  it('reopens where the member stopped after a tab switch or a relaunch, until they finish', async () => {
    const khatma = makeKhatma('k1');
    const storedPageKey = `khatma.assignedReaderPage.${khatma.id}.${amina.id}`;
    const readPagesKey = `khatma.assignedReaderRead.${khatma.id}.${amina.id}`;
    const markRoundDone = vi
      .fn<WriteOperations['markRoundDone']>()
      .mockResolvedValue(undefined);
    const data = {
      roster: [amina],
      khatmas: [khatma],
      assignments: {
        [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
      },
    };
    const first = renderMember({ route: `/khatma/${khatma.id}/read`, data });
    const historyLength = window.history.length;

    await first.user.click(await screen.findByRole('button', { name: /التالية/ }));
    expect(screen.getByText('2 من 3')).toBeVisible();
    // The hash names the open page without stacking a history entry per page,
    // and the place is kept on this device.
    expect(window.location.hash).toBe(`#/khatma/${khatma.id}/read/11`);
    expect(window.history.length).toBe(historyLength);
    expect(localStorage.getItem(storedPageKey)).toBe('11');
    expect(localStorage.getItem(readPagesKey)).toBe('[10]');

    // Switch tabs, then come back through a link that names no page.
    await first.user.click(screen.getByRole('link', { name: strings.nav.personal }));
    await first.user.click(
      await screen.findByRole('link', {
        name: `${strings.reader.readMyPages}: سلسلة k1 1`,
      }),
    );
    expect(await screen.findByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();
    first.unmount();

    // Close the app entirely and launch it again.
    const relaunched = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data,
      operations: { ...writeOperations, markRoundDone },
    });
    expect(await screen.findByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();

    // Finishing the pages forgets the place.
    await relaunched.user.click(
      screen.getByRole('button', { name: strings.member.finishedToday }),
    );
    expect(
      await screen.findByText((content) => content.includes(strings.member.doneToday)),
    ).toBeVisible();
    expect(markRoundDone).toHaveBeenCalledWith(
      khatma.id,
      amina.id,
      1,
      [khatma.id],
      expect.any(Number),
    );
    expect(localStorage.getItem(storedPageKey)).toBeNull();
    expect(localStorage.getItem(readPagesKey)).toBeNull();
    relaunched.unmount();

    // A round finished on another device ignores, and clears, a stale place.
    localStorage.setItem(storedPageKey, '11');
    renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        ...data,
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])], { 1: 100 })],
        },
      },
    });
    expect(await screen.findByText('1 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 10')).toBeVisible();
    expect(localStorage.getItem(storedPageKey)).toBeNull();
  });

  it('greys out pages turned past, rings the last open page, and offers to resume it', async () => {
    const khatma = makeKhatma('k1');
    const readPagesKey = `khatma.assignedReaderRead.${khatma.id}.${amina.id}`;
    const tile = (page: number, state?: string): string =>
      `${strings.reader.readPage} ${page}${state ? `، ${state}` : ''}`;
    const resume = `${strings.reader.resumeFromPage} 11`;
    const { user } = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
        },
      },
    });

    await user.click(await screen.findByRole('button', { name: /التالية/ }));
    await user.click(screen.getByRole('button', { name: /التالية/ }));
    expect(screen.getByText('3 من 3')).toBeVisible();
    // Going back marks nothing new; the page now open is where they stopped.
    await user.click(screen.getByRole('button', { name: /السابقة/ }));
    expect(screen.getByText('2 من 3')).toBeVisible();
    expect(localStorage.getItem(readPagesKey)).toBe('[10,11]');

    // The personal page: read tiles greyed, the open page ringed, a resume button.
    await user.click(screen.getByRole('link', { name: strings.nav.personal }));
    expect(
      await screen.findByRole('link', { name: tile(10, strings.reader.pageAlreadyRead) }),
    ).toHaveAttribute('data-page-state', 'read');
    expect(
      screen.getByRole('link', { name: tile(11, strings.reader.stoppedHere) }),
    ).toHaveAttribute('data-page-state', 'here');
    expect(screen.getByRole('link', { name: tile(12) })).not.toHaveAttribute(
      'data-page-state',
    );
    expect(screen.getByRole('link', { name: resume })).toHaveAttribute(
      'href',
      `#/khatma/${khatma.id}/read/11`,
    );

    // The khatma list (the first screen on reopening the app) and the khatma
    // landing offer the same resume.
    await user.click(screen.getByRole('link', { name: strings.nav.khatmas }));
    expect(await screen.findByRole('link', { name: resume })).toBeVisible();
    await user.click(
      screen.getByRole('link', { name: `${strings.member.openKhatma}: سلسلة k1 1` }),
    );
    expect(
      await screen.findByRole('link', { name: tile(11, strings.reader.stoppedHere) }),
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: strings.reader.readMyPages }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: resume }));
    expect(await screen.findByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();
  });

  it('tracks a Quran Wird the same way on its landing page', async () => {
    const wird = makeKhatma('w1', {
      kind: 'wird',
      seriesName: 'ورد الصباح',
      scope: { kind: 'juz', juzIds: [1] },
      totalPages: 3,
      remainingPages: [10, 11, 12],
      duaReciterId: '',
      roundCount: 0,
      completionCount: 0,
      pastMemberIds: [],
    });
    const { user } = renderMember({
      route: `/khatma/${wird.id}/read`,
      data: { roster: [amina], khatmas: [wird], wirdCompletions: { [wird.id]: [] } },
    });

    // A Wird's pages keep their header and running head in view as well.
    const back = await screen.findByRole('link', { name: strings.common.back });
    expect(back.closest('[data-reader-header]')).toHaveStyle({ position: 'sticky' });
    await waitFor(() =>
      expect(document.querySelector('[data-page-head]')).toHaveAttribute('data-sticky'),
    );
    await user.click(await screen.findByRole('button', { name: /التالية/ }));
    expect(screen.getByText('2 من 3')).toBeVisible();
    await user.click(back);

    expect(
      await screen.findByRole('link', {
        name: `${strings.reader.readPage} 10، ${strings.reader.pageAlreadyRead}`,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', {
        name: `${strings.reader.readPage} 11، ${strings.reader.stoppedHere}`,
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: `${strings.reader.resumeFromPage} 11` }),
    ).toHaveAttribute('href', `#/khatma/${wird.id}/read/11`);
  });

  it('opens on the page a link names, else the remembered page, else the first page', async () => {
    const khatma = makeKhatma('k1');
    const storedPageKey = `khatma.assignedReaderPage.${khatma.id}.${amina.id}`;
    const data = {
      roster: [amina],
      khatmas: [khatma],
      assignments: {
        [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
      },
    };

    localStorage.setItem(storedPageKey, '11');
    const linked = renderMember({ route: `/khatma/${khatma.id}/read/12`, data });
    expect(await screen.findByText('3 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 12')).toBeVisible();
    // Opening a linked page makes it the member's place.
    expect(localStorage.getItem(storedPageKey)).toBe('12');
    linked.unmount();

    // A link to a page that is not assigned falls back to the remembered page.
    const unassigned = renderMember({ route: `/khatma/${khatma.id}/read/99`, data });
    expect(await screen.findByText('3 من 3')).toBeVisible();
    unassigned.unmount();

    // A page remembered from an older round is not one of today's pages.
    localStorage.setItem(storedPageKey, '50');
    renderMember({ route: `/khatma/${khatma.id}/read`, data });
    expect(await screen.findByText('1 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 10')).toBeVisible();
  });

  it('opens the reader on the page tile picked from the personal page', async () => {
    const khatma = makeKhatma('k1');
    const harness = renderMember({
      route: '/personal',
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
        },
      },
    });

    await harness.user.click(
      screen.getByRole('link', { name: `${strings.reader.readPage} 11` }),
    );

    expect(await screen.findByText('2 من 3')).toBeVisible();
    expect(screen.getByText('صفحة 11')).toBeVisible();
    expect(window.location.hash).toBe(`#/khatma/${khatma.id}/read/11`);
    expect(await screen.findByText(/page-body-11/)).toBeVisible();
  });

  it('shows loading, no-pages, and paused states', () => {
    const loading = renderMember({
      route: '/khatma/k1/read',
      data: { roster: [amina] },
    });
    expect(screen.getByText(strings.common.loading)).toBeVisible();
    loading.unmount();

    const foreign = makeKhatma('foreign', { memberIds: ['someone-else'] });
    const notMine = renderMember({
      route: '/khatma/foreign/read',
      data: { roster: [amina], khatmas: [foreign] },
    });
    expect(screen.getByText(strings.reader.noPagesToday)).toBeVisible();
    notMine.unmount();

    const khatma = makeKhatma('k1');
    renderMember({
      route: '/khatma/k1/read',
      data: {
        roster: [{ ...amina, enabled: false }],
        khatmas: [khatma],
        assignments: { [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11])])] },
      },
    });
    expect(screen.getByText(strings.reader.noPagesToday)).toBeVisible();
    expect(screen.getByRole('link', { name: strings.member.back })).toHaveAttribute(
      'href',
      '#/khatma/k1',
    );
  });

  it('surfaces a save error when finishing fails', async () => {
    const khatma = makeKhatma('k1');
    const markRoundDone = vi
      .fn<WriteOperations['markRoundDone']>()
      .mockRejectedValue(new Error('offline'));
    const harness = renderMember({
      route: `/khatma/${khatma.id}/read`,
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: {
          [khatma.id]: [makeAssignment(amina.id, [round(1, [10, 11, 12])])],
        },
      },
      operations: { ...writeOperations, markRoundDone },
    });

    await harness.user.click(
      await screen.findByRole('button', { name: strings.member.finishedToday }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.member.saveError);
  });
});
