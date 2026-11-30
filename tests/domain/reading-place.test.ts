import { describe, expect, it } from 'vitest';
import { NO_READING_PLACE, readingPlace, withPageRead } from '@/domain/readingPlace';

describe('readingPlace', () => {
  it('has no place before the member starts', () => {
    expect(readingPlace([10, 11, 12], { lastPage: null, readPages: [] })).toEqual(
      NO_READING_PLACE,
    );
  });

  it('resumes on the last open page and lists the pages turned past', () => {
    expect(readingPlace([10, 11, 12], { lastPage: 11, readPages: [11, 10, 10] })).toEqual(
      { readPages: [10, 11], lastPage: 11, resumePage: 11 },
    );
  });

  it('counts only pages still assigned, so older rounds and redistributions drop out', () => {
    expect(readingPlace([20, 21], { lastPage: 11, readPages: [10, 11, 20] })).toEqual({
      readPages: [20],
      lastPage: undefined,
      resumePage: 21,
    });
  });

  it('resumes on the final page once every page was turned past without a last page', () => {
    expect(readingPlace([10, 11], { lastPage: null, readPages: [10, 11] })).toMatchObject(
      { resumePage: 11 },
    );
  });
});

describe('withPageRead', () => {
  it('adds the page in order and keeps the list to the assigned pages', () => {
    expect(withPageRead([12, 40], 10, [10, 11, 12])).toEqual([10, 12]);
    expect(withPageRead([10], 10, [10, 11])).toEqual([10]);
    expect(withPageRead([], 99, [10, 11])).toEqual([]);
  });
});
