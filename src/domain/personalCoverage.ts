import { isChunkCompleted } from '@/domain/chunkStatus';
import { coverageCycleCount, currentCyclePages } from '@/domain/coverageCycle';
import { QURAN_TOTAL_PAGES } from '@/domain/quranPages';
import type { Assignment, WirdCompletion } from '@/domain/types';

export interface PersonalCoverageInput {
  memberId: string;
  assignments: readonly Assignment[];
  wirdCompletions?: readonly WirdCompletion[];
  /** Person.completedPages */
  cyclePages: readonly number[];
  /** Person.coverageCycles */
  completedCycles?: number;
}

export interface PersonalCoverage {
  /** Lifetime reads and current coverage both index page 1 at zero. */
  reads: number[];
  covered: boolean[];
  coveredCount: number;
  completedCycles: number;
}

function validPage(page: number) {
  return Number.isInteger(page) && page >= 1 && page <= QURAN_TOTAL_PAGES;
}

/**
 * The pages of the personal khatma the member is reading now. A stored set
 * that holds every page is a finished one (`coverageCycle.ts`): it counts as
 * a completed personal khatma and the current one is still empty.
 */
export function currentCoveragePages(pages: readonly number[]) {
  return currentCyclePages(pages);
}

function finishedSet(pages: readonly number[]) {
  return new Set(pages.filter(validPage)).size >= QURAN_TOTAL_PAGES;
}

export function personalCoverage({
  memberId,
  assignments,
  wirdCompletions = [],
  cyclePages,
  completedCycles = 0,
}: PersonalCoverageInput): PersonalCoverage {
  const cycles = coverageCycleCount(completedCycles) + (finishedSet(cyclePages) ? 1 : 0);
  const current = currentCoveragePages(cyclePages);
  const covered = Array.from({ length: QURAN_TOTAL_PAGES }, (_, i) => current.has(i + 1));
  const reads = Array<number>(QURAN_TOTAL_PAGES).fill(0);

  function credit(pages: readonly number[]) {
    for (const page of new Set(pages)) {
      if (validPage(page)) reads[page - 1]!++;
    }
  }

  for (const assignment of assignments) {
    if (assignment.memberId !== memberId) continue;
    for (const chunk of assignment.rounds) {
      if (chunk.pages.length > 0 && isChunkCompleted(assignment, chunk))
        credit(chunk.pages);
    }
  }
  for (const completion of wirdCompletions) {
    if (completion.memberId === memberId) credit(completion.pages);
  }

  // Older khatmas may no longer list this member. The roster proves a minimum.
  return {
    reads: reads.map((count, i) => Math.max(count, cycles + (covered[i] ? 1 : 0))),
    covered,
    coveredCount: current.size,
    completedCycles: cycles,
  };
}

export interface JuzBlock {
  juz: number;
  pages: number[];
}

export function juzBlocks(juzToPages: Record<number, [number, number]>): JuzBlock[] {
  const blocks: JuzBlock[] = [];
  for (let juz = 1; juz <= 30; juz++) {
    const range = juzToPages[juz];
    if (!range) continue;
    const [first, last] = range;
    blocks.push({
      juz,
      pages: Array.from({ length: last - first + 1 }, (_, i) => first + i),
    });
  }
  return blocks;
}
