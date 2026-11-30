import { useMemo } from 'react';
import {
  readAssignedReaderPage,
  readAssignedReaderReadPages,
  rememberAssignedReaderReadPages,
} from '@/app/persistence';
import {
  NO_READING_PLACE,
  readingPlace,
  withPageRead,
  type ReadingPlace,
} from '@/domain/readingPlace';

/**
 * This member's place in one khatma's (or Wird's) assigned pages on this
 * device, for the page tiles and the resume buttons. A finished set has no
 * place. Read when the page set changes rather than watched: the reader that
 * writes it is always another screen, and coming back remounts this one.
 */
export function useReadingPlace(
  seriesId: string,
  memberId: string,
  pages: readonly number[],
  finished: boolean,
): ReadingPlace {
  return useMemo(
    () =>
      finished
        ? NO_READING_PLACE
        : readingPlace(pages, {
            lastPage: readAssignedReaderPage(seriesId, memberId),
            readPages: readAssignedReaderReadPages(seriesId, memberId),
          }),
    [seriesId, memberId, pages, finished],
  );
}

/** The member moved on from `page`: it now counts as read on this device. */
export function markAssignedPageRead(
  seriesId: string,
  memberId: string,
  page: number,
  pages: readonly number[],
): void {
  rememberAssignedReaderReadPages(
    seriesId,
    memberId,
    withPageRead(readAssignedReaderReadPages(seriesId, memberId), page, pages),
  );
}
