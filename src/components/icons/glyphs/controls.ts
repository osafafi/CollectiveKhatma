const checkCircleShape = 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z';
const warningShape = 'M10 4.6Q12 1.3 14 4.6L21 17Q22.5 20.5 18.5 20.5h-13Q1.5 20.5 3 17Z';
const deleteShape = 'M5.5 7l.9 11q.2 3 3.2 3h4.8q3 0 3.2-3l.9-11Z';
const saveShape = 'M4 7q0-3 3-3h9l4 4v9q0 3-3 3H7q-3 0-3-3Z';
const editShape = 'M4 16 15.7 4.3Q18 2 20 4t-.3 4.3L8 20l-5 1ZM14 6l4 4';
const copyShape = 'M9 10q0-3 3-3h6q3 0 3 3v8q0 3-3 3h-6q-3 0-3-3Z';
const shareShape =
  'M8.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0ZM20.6 5.6a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0ZM20.6 18.4a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0Z';
const sendShape =
  'M3.6 10.7 19 3.8q2-.9 1.5 1.3l-4 14.4q-.6 2.3-2.1.5L10 14l-6.2-1.4q-2.2-.6-.2-1.9Z';
const searchShape = 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z';
const filterShape = 'M4.5 4.5h15q2.4 0 .9 2L14 14v4.2l-4 2V14L3.6 6.5q-1.5-2 .9-2Z';
const eyeShape = 'M3 12Q6 5.5 12 5.5T21 12Q18 18.5 12 18.5T3 12Z';
const playShape = 'M6 6Q6 2.6 9 4.4L19 10.3Q21.8 12 19 13.7L9 19.6Q6 21.4 6 18Z';
const pauseShape =
  'M5 6q0-2 2-2h1q2 0 2 2v12q0 2-2 2H7q-2 0-2-2ZM14 6q0-2 2-2h1q2 0 2 2v12q0 2-2 2h-1q-2 0-2-2Z';
const stopShape =
  'M4.5 8Q4.5 4.5 8 4.5h8q3.5 0 3.5 3.5v8q0 3.5-3.5 3.5H8q-3.5 0-3.5-3.5Z';
const skipNextShape = 'M5 7q0-3 2.5-1.3l7 4.9q2 1.4 0 2.8l-7 4.9Q5 20 5 17ZM19 5v14';
const skipPreviousShape =
  'M19 7q0-3-2.5-1.3l-7 4.9q-2 1.4 0 2.8l7 4.9Q19 20 19 17ZM5 5v14';
const volumeShape =
  'M3 10q0-1.5 1.5-1.5H7l4-3.4Q13 3.5 13 6v12q0 2.5-2 .9l-4-3.4H4.5Q3 15.5 3 14Z';

export const controls = {
  check: { outline: 'M4 12.5 9.5 18 20 6.5' },
  'check-circle': {
    outline: checkCircleShape + 'M7.8 12.2l2.8 2.9 5.8-6.3',
    fill: checkCircleShape,
  },
  warning: {
    outline: warningShape + 'M12 9v4m0 3.6v.1',
    fill: warningShape,
  },
  error: {
    outline: checkCircleShape + 'M9 9l6 6m0-6-6 6',
    fill: checkCircleShape,
  },
  info: {
    outline: checkCircleShape + 'M11 11h1v5h1M12 7.6v.1',
    fill: checkCircleShape,
  },
  clock: {
    outline: checkCircleShape + 'M12 6.6V12l3.6 2.3',
    fill: checkCircleShape,
    detail: 'M12 3v9l7.6 4.8A9 9 0 0 0 12 3Z',
  },
  history: {
    outline: 'M3.4 5v5h5M3.6 10A8.7 8.7 0 1 1 5 17M12 7.5V12l3 2',
    fill: checkCircleShape,
  },
  offline: {
    outline:
      'M3.5 3.5l17 17M3 9q1.5-1.4 3.5-2.2M10 5.8Q16 5 21 9M6 12.5q2-1.8 4.4-2M15 11q1.6.4 3 1.5M9 16q3-2.5 6 0M12 19.3v.1',
  },
  sync: {
    outline: 'M4 10Q5.5 4 12 4q5 0 8 5M20 4v5h-5M20 14q-1.5 6-8 6-5 0-8-5m0 5v-5h5',
  },
  add: { outline: 'M4 12h16M12 4v16' },
  close: { outline: 'M5.5 5.5l13 13m0-13-13 13' },
  delete: {
    outline: deleteShape + 'M3.5 7h17M9 7V5q0-2 2-2h2q2 0 2 2v2M10 11v6m4-6v6',
    fill: deleteShape,
  },
  save: {
    outline: saveShape + 'M9 4v5h6V4M8 20v-5q0-2 2-2h4q2 0 2 2v5',
    fill: saveShape,
    detail: 'M9 4v5h6V4Z',
  },
  edit: {
    outline: editShape,
    fill: editShape,
  },
  copy: {
    outline: copyShape + 'M5 17q-2 0-2-3V6q0-3 3-3h8',
    fill: copyShape,
  },
  share: {
    outline: shareShape + 'M8.3 10.8l7.4-4M8.3 13.2l7.4 4',
    fill: shareShape,
  },
  send: {
    outline: sendShape + 'M10 14 20 4.4',
    fill: sendShape,
    detail: 'M10 14 20 4.4l-3.5 15.1q-.6 2.3-2.1.5Z',
  },
  search: {
    outline: searchShape + 'M15.5 15.5 21 21',
    fill: searchShape,
  },
  filter: {
    outline: filterShape,
    fill: filterShape,
  },
  more: {
    outline:
      'M4.45 12a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM11.45 12a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM18.45 12a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0Z',
  },
  refresh: { outline: 'M20.5 4.5V10H15M20.3 10a8.5 8.5 0 1 0-.8 6' },
  swap: { outline: 'M3 8h17l-4-4M21 16H4l4 4' },
  undo: { outline: 'M9 4 3.5 9.5 9 15M4 9.5h9q7.5 0 7.5 7V19' },
  install: { outline: 'M12 3v12m-5-5 5 5 5-5M3.5 15v2.5q0 3 3 3h11q3 0 3-3V15' },
  link: {
    outline:
      'M10 7.5l2.8-2.8a4.6 4.6 0 0 1 6.5 6.5L16.5 14M7.5 10l-2.8 2.8a4.6 4.6 0 0 0 6.5 6.5l2.8-2.8M9 15l6-6',
  },
  eye: {
    outline: eyeShape + 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    fill: eyeShape,
    detail: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  },
  'drag-handle': {
    outline:
      'M8.45 5.5a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM8.45 12a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM8.45 18.5a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM14.45 5.5a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM14.45 12a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0ZM14.45 18.5a.55 .55 0 1 0 1.1 0 .55 .55 0 1 0-1.1 0Z',
  },
  'chevron-left': { outline: 'M15 5.5 8.5 12l6.5 6.5' },
  'chevron-right': { outline: 'M9 5.5l6.5 6.5L9 18.5' },
  'chevron-up': { outline: 'M5.5 15 12 8.5l6.5 6.5' },
  'chevron-down': { outline: 'M5.5 9l6.5 6.5L18.5 9' },
  'arrow-left': { outline: 'M20 12H4m7-7-7 7 7 7' },
  'arrow-right': { outline: 'M4 12h16m-7-7 7 7-7 7' },
  play: {
    outline: playShape,
    fill: playShape,
  },
  pause: {
    outline: pauseShape,
    fill: pauseShape,
  },
  stop: {
    outline: stopShape,
    fill: stopShape,
  },
  'skip-next': {
    outline: skipNextShape,
    fill: skipNextShape,
  },
  'skip-previous': {
    outline: skipPreviousShape,
    fill: skipPreviousShape,
  },
  volume: {
    outline: volumeShape + 'M16.5 9q2 3 0 6M19 6q4.5 6 0 12',
    fill: volumeShape,
  },
} as const;
