/**
 * Where a member stands in one set of assigned pages, on this device: pages
 * they turned past count as read, and the page they last had open is where
 * they stopped. Only pages still assigned count, so a redistribution or a new
 * round quietly drops the rest.
 */
export interface ReadingPlace {
  /** Assigned pages the member turned past, ascending. */
  readonly readPages: readonly number[];
  /** The assigned page they last had open, if any. */
  readonly lastPage: number | undefined;
  /**
   * Where to pick up again: the last open page, else the first page not yet
   * read once some are. Undefined until the member has started.
   */
  readonly resumePage: number | undefined;
}

export const NO_READING_PLACE: ReadingPlace = {
  readPages: [],
  lastPage: undefined,
  resumePage: undefined,
};

export function readingPlace(
  pages: readonly number[],
  saved: { lastPage: number | null; readPages: readonly number[] },
): ReadingPlace {
  const assigned = new Set(pages);
  const readPages = ascendingUnique(saved.readPages.filter((page) => assigned.has(page)));
  const lastPage =
    saved.lastPage !== null && assigned.has(saved.lastPage) ? saved.lastPage : undefined;
  const read = new Set(readPages);
  const resumePage =
    lastPage ??
    (readPages.length > 0
      ? (pages.find((page) => !read.has(page)) ?? pages[pages.length - 1])
      : undefined);
  return { readPages, lastPage, resumePage };
}

/**
 * The read pages once the member moves on from `page`, kept to the assigned
 * set so pages from an earlier round never linger.
 */
export function withPageRead(
  readPages: readonly number[],
  page: number,
  pages: readonly number[],
): number[] {
  const assigned = new Set(pages);
  return ascendingUnique(
    [...readPages, page].filter((candidate) => assigned.has(candidate)),
  );
}

function ascendingUnique(pages: readonly number[]): number[] {
  return [...new Set(pages)].sort((left, right) => left - right);
}
