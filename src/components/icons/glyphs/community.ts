const adjustShape =
  'M6 3v9m0 5v4M12 3v3m0 5v10M18 3v11m0 5v2M4 12h4v5H4ZM10 6h4v5h-4ZM16 14h4v5h-4Z';
const targetShape = 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z';
const calendarShape = 'M3.5 8q0-3 3-3h11q3 0 3 3v10q0 3-3 3h-11q-3 0-3-3Z';
const bellShape = 'M4 17q2-3 2-7a6 6 0 1 1 12 0q0 4 2 7Z';
const messageShape = 'M21 12a9 9 0 0 1-12 8.5L3 21l1-5A9 9 0 1 1 21 12Z';
const gridShape =
  'M3 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM3 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2ZM14 16q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2Z';
const imageShape = 'M3 7q0-4 4-4h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4Z';
const flameShape =
  'M10 3Q16 5 16 11Q18 10 18 8C23 15 18.5 21 12 21S2 15.4 6 9Q6 12 8 12Q12 8 10 3Z';
const shieldShape = 'M12 3Q16 5.5 20 6v4q0 7.5-8 11-8-3.5-8-11V6Q8 5.5 12 3Z';
const medalShape = 'M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0Z';
const starShape =
  'M11 4q1-2 2 0l2.2 4.4 5 .8q2 .3.5 1.8l-3.6 3.6.8 4.9q.3 2-1.5 1L12 18.2l-4.4 2.3q-1.8 1-1.5-1l.8-4.9L3.3 11q-1.5-1.5.5-1.8l5-.8Z';

export const community = {
  'user-add': {
    outline:
      'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6M18 7v6m-3-3h6',
    fill: 'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6Z',
  },
  'user-remove': {
    outline: 'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6M15 10h6',
    fill: 'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6Z',
  },
  'user-pause': {
    outline:
      'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6M16 7v6m4-6v6',
    fill: 'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6Z',
  },
  'user-check': {
    outline:
      'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6M15 10l2 2 4-5',
    fill: 'M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM3 20q0-6 6-6t6 6Z',
  },
  distribute: {
    outline:
      'M8.5 3H13l2.5 2.5V10h-7ZM9 7Q5 7 5 11m10-4q4 0 4 4M7 15.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM21 15.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM2.5 21q2.5-3 5 0m9 0q2.5-3 5 0',
    fill: 'M8.5 3H13l2.5 2.5V10h-7Z',
  },
  adjust: {
    outline: adjustShape,
    fill: adjustShape,
  },
  round: {
    outline: 'M4 9a8.5 8.5 0 1 1 .3 7M3 4.5 4 9l4.5-1M9 12l3 3 3-3-3-3Z',
    fill: 'M9 12l3 3 3-3-3-3Z',
  },
  target: {
    outline: targetShape + 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 12v.1',
    fill: targetShape,
  },
  calendar: {
    outline: calendarShape + 'M8 3v4m8-4v4M3.5 10h17M8 15h3',
    fill: calendarShape,
  },
  bell: {
    outline: bellShape + 'M10 20q2 2 4 0',
    fill: bellShape,
    detail: 'M12 4q-6 0-6 6 0 4-2 7h8Z',
  },
  message: {
    outline: messageShape + 'M8 10h8m-8 4h5',
    fill: messageShape,
  },
  reminder: {
    outline:
      'M4 17q2-3 2-7 0-5 5-6M18 13l2 4H4m6 3q2 2 4 0M21 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
    fill: bellShape,
    detail: 'M21 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  },
  chart: {
    outline: 'M3 20h18M5 20v-8h4v8m0 0V4h6v16m0 0V9h4v11',
    fill: 'M5 20v-8h4V4h6v5h4v11Z',
    detail: 'M9 20V4h6v16Z',
  },
  grid: {
    outline: gridShape,
    fill: gridShape,
    detail: 'M14 5q0-2 2-2h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2Z',
  },
  image: {
    outline:
      imageShape +
      'M3.5 18l5-5q1.5-1.5 3 0l2 2 3-3q1.5-1.5 3 0l1.5 1.5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
    fill: imageShape,
  },
  flame: {
    outline: flameShape,
    fill: flameShape,
    detail: 'M12 12Q19 20 12 21Q5 20 12 12Z',
  },
  shield: {
    outline: shieldShape,
    fill: shieldShape,
    detail: 'M12 3Q16 5.5 20 6v4q0 7.5-8 11Z',
  },
  medal: {
    outline: medalShape + 'M8 10 4 3h5l3 6 3-6h5l-4 7',
    fill: medalShape,
    detail: 'M12 11l3 4-3 4-3-4Z',
  },
  star: {
    outline: starShape,
    fill: starShape,
    detail: 'M12 3v15.2l-4.4 2.3q-1.8 1-1.5-1l.8-4.9L3.3 11q-1.5-1.5.5-1.8l5-.8Z',
  },
} as const;
