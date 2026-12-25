const homeShape =
  'M3.4 11Q3.4 9.3 4.8 8.2L10 4Q12 2.4 14 4L19.2 8.2Q20.6 9.3 20.6 11V17Q20.6 21 16.6 21H7.4Q3.4 21 3.4 17Z';
const khatmasShape =
  'M12 13Q8 10.5 3.5 11v7.8Q8 18.4 12 21Q16 18.4 20.5 18.8V11Q16 10.5 12 13Z';
const personShape =
  'M15.8 7.2a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0ZM5 19.2C5 16 8 14 12 14s7 2 7 5.2Q19 21 17 21H7Q5 21 5 19.2Z';
const settingsShape =
  'M3 7.5h3m5 0h10M3 16.5h10m5 0h3M11 7.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 16.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z';
const book =
  'M12 8Q8.7 5.3 4.3 5.6Q3 5.7 3 7v10q0 1.2 1.3 1.1Q8.5 17.8 12 20Q15.5 17.8 19.7 18.1Q21 18.2 21 17V7Q21 5.7 19.7 5.6Q15.3 5.3 12 8Z';
const bookmarkShape =
  'M5.5 7Q5.5 3 9.5 3h5q4 0 4 4v12.5q0 2-1.7.9L12 17l-4.8 3.4q-1.7 1.1-1.7-.9Z';
const pageShape = 'M5 6.5Q5 3 8.5 3H14l5 5v9.5Q19 21 15.5 21h-7Q5 21 5 17.5Z';
const pagesShape = 'M8 6Q8 3 11 3h6q3 0 3 3v9q0 3-3 3h-6q-3 0-3-3Z';
const duaHandsShape = 'M12 2Q12.5 5 15.4 5.5 12.5 6 12 9 11.5 6 8.6 5.5 11.5 5 12 2Z';
const crescent = 'M19.9 15.3A8.8 8.8 0 1 1 9 3.7a8.4 8.4 0 0 0 10.9 11.6Z';
const rosetteShape =
  'M12 3l2.6 2.6h3.8v3.8L21 12l-2.6 2.6v3.8h-3.8L12 21l-2.6-2.6H5.6v-3.8L3 12l2.6-2.6V5.6h3.8Z';
const sparkleShape =
  'M10 4Q11 11 17 12.5Q11 14 10 21Q9 14 3 12.5Q9 11 10 4ZM19 3v5m-2.5-2.5h5';
const lanternShape = 'M6.5 9Q6.5 6.5 12 4Q17.5 6.5 17.5 9L19 19Q12 22.6 5 19Z';
const sunShape =
  'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 3v1.5M12 19.5V21M3 12h1.5m15 0H21M5.6 5.6l1 1m10.8 10.8 1 1M5.6 18.4l1-1M17.4 6.6l1-1';

export const reading = {
  home: {
    outline: homeShape + 'M9.4 21v-5a2.6 2.6 0 0 1 5.2 0v5',
    fill: homeShape,
    detail: 'M9.4 21v-5a2.6 2.6 0 0 1 5.2 0v5Z',
  },
  khatmas: {
    outline:
      khatmasShape +
      'M12 13v8M14.6 5.6a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0ZM6.8 7a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0ZM20.8 7a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 1 1 3.6 0Z',
    fill: khatmasShape,
    detail: 'M12 13Q16 10.5 20.5 11v7.8Q16 18.4 12 21Z',
  },
  person: {
    outline: personShape,
    fill: personShape,
    detail: 'M15.8 7.2a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0Z',
  },
  people: {
    outline:
      'M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM16 5a3.2 3.2 0 0 1 0 6.3M17.5 14.8Q21 15.7 21 19M3 19q0-5 6-5t6 5q0 1-1 1H4q-1 0-1-1Z',
    fill: 'M3 19q0-5 6-5t6 5v1H3Z',
  },
  settings: {
    outline: settingsShape,
    fill: settingsShape,
  },
  mushaf: {
    outline: book + 'M12 8v12M16.5 9.5l1.8 2.6-1.8 2.6-1.8-2.6Z',
    fill: book,
    detail: 'M12 8Q8.7 5.3 4.3 5.6Q3 5.7 3 7v10q0 1.2 1.3 1.1Q8.5 17.8 12 20Z',
  },
  bookmark: {
    outline: bookmarkShape,
    fill: bookmarkShape,
    detail: 'M12 3h2.5q4 0 4 4v12.5q0 2-1.7.9L12 17Z',
  },
  page: {
    outline: pageShape + 'M14 3v3q0 2 2 2h3M9 12h6m-6 4h4',
    fill: pageShape,
    detail: 'M14 3v3q0 2 2 2h3Z',
  },
  pages: {
    outline: pagesShape + 'M4 7v10q0 4 4 4h8',
    fill: pagesShape,
  },
  'text-size': { outline: 'M3 12v-1h7v1M6.5 11v8M10 7V5h11v2M15.5 5v14M13 19h5' },
  tafsir: {
    outline: book + 'M12 8v12M6 10l3 .8M6 13.5l3 .8M15 10.8l3-.8',
    fill: book,
  },
  'dua-hands': {
    outline:
      'M12 21C6.2 21 2 17.5 2 12V7.5C2 5.3 4.4 5.1 5 7.1L6.3 12M12 21C17.8 21 22 17.5 22 12V7.5C22 5.3 19.6 5.1 19 7.1L17.7 12M8.4 16 6 13.5C4.9 12.2 6.4 10.7 7.8 11.6L10 13C11.4 14 12 15.4 12 17.2V21M15.6 16 18 13.5C19.1 12.2 17.6 10.7 16.2 11.6L14 13C12.6 14 12 15.4 12 17.2M12 2Q12.5 5 15.4 5.5 12.5 6 12 9 11.5 6 8.6 5.5 11.5 5 12 2Z',
    fill: duaHandsShape,
  },
  wird: {
    outline:
      crescent + 'M17.5 3Q18 6.8 21.5 7.5Q18 8.2 17.5 12Q17 8.2 13.5 7.5Q17 6.8 17.5 3Z',
    fill: crescent,
    detail: 'M17.5 3Q18 6.8 21.5 7.5Q18 8.2 17.5 12Q17 8.2 13.5 7.5Q17 6.8 17.5 3Z',
  },
  rosette: {
    outline: rosetteShape,
    fill: rosetteShape,
    detail: 'M12 7l5 5-5 5-5-5Z',
  },
  sparkle: {
    outline: sparkleShape,
    fill: sparkleShape,
  },
  lantern: {
    outline: lanternShape + 'M12 4V2.5M6.5 9h11M12 12l2 3-2 3-2-3Z',
    fill: lanternShape,
    detail: 'M12 12l2 3-2 3-2-3Z',
  },
  sun: {
    outline: sunShape,
    fill: sunShape,
  },
  moon: {
    outline: crescent,
    fill: crescent,
    detail: 'M9 3.7a8.4 8.4 0 0 0 10.9 11.6Q6 20 9 3.7Z',
  },
} as const;
