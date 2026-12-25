import { expect, it } from 'vitest';
import {
  cssMatrix,
  foldCrease,
  foldLayers,
  foldReach,
  foldedStretch,
  transformPoint,
  type FoldGesture,
  type Matrix,
  type Point,
} from '@/app/member/reader/pageFold';

/** A phone page, all of it on screen, touched in its lower half. */
const page: FoldGesture = {
  width: 360,
  height: 700,
  top: 0,
  bottom: 700,
  travel: 0,
  landed: 500,
  row: 500,
};
const creaseX = (gesture: FoldGesture, y: number) => {
  const crease = foldCrease(gesture);
  return crease.at + (y - crease.row) * crease.lean;
};
/** Where a point of the sheet's back ends up on the page once folded over. */
const folded = (gesture: FoldGesture, [x, y]: Point, mirrored = false): Point => {
  const layers = foldLayers(gesture, mirrored);
  return transformPoint(
    layers.cover,
    transformPoint(layers.flap, [x, y - foldedStretch(gesture).top]),
  );
};
/** A point of the page as the uncovered side's window sees it. */
const inWindow = (gesture: FoldGesture, point: Point): Point =>
  transformPoint(foldLayers(gesture).stage, point);
const corners = (gesture: FoldGesture): Point[] => [
  [0, gesture.top],
  [gesture.width, gesture.top],
  [gesture.width, gesture.bottom],
  [0, gesture.bottom],
];
const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const determinant = (matrix: Matrix) => matrix[0] * matrix[3] - matrix[1] * matrix[2];
const angle = (lean: number) => (Math.atan(lean) * 180) / Math.PI;

it('crosses the finger row as far in as the finger has travelled', () => {
  for (const travel of [20, 90, 200, 340]) {
    const crease = foldCrease({ ...page, travel });
    expect(crease.at).toBe(travel);
    expect(crease.row).toBe(500);
  }
});

it('leads with the corner nearer to where the finger landed', () => {
  const low = foldCrease({ ...page, travel: 120 });
  const high = foldCrease({ ...page, travel: 120, landed: 150, row: 150 });
  expect(low.lean).toBeGreaterThan(0);
  expect(high.lean).toBeLessThan(0);
  // A plain sideways swipe is still clearly diagonal, not a ruler line.
  expect(angle(low.lean)).toBeGreaterThan(15);
  expect(angle(low.lean)).toBeLessThan(30);
  expect(angle(high.lean)).toBeCloseTo(-angle(low.lean), 5);
});

it('opens from nothing, hinged on one point of the outer edge', () => {
  // Before the finger moves the crease is the outer edge itself: the window
  // over the uncovered side lies wholly off the page, and so does the sheet's
  // back, on the wrong side of its own window.
  const reach = foldReach(page);
  for (const y of [0, reach, 2 * reach]) {
    expect(transformPoint(foldLayers(page).bared, [0, y])[0]).toBeCloseTo(-reach, 6);
    expect(transformPoint(foldLayers(page).bared, [reach, y])[0]).toBeCloseTo(0, 6);
  }
  for (const corner of corners(page)) expect(folded(page, corner)[0]).toBeLessThan(0.001);
  expect(foldLayers(page).lift).toBe(0);
  // While it opens the crease swings about the same point of the edge.
  const hinge = (travel: number) => {
    const crease = foldCrease({ ...page, travel });
    return crease.row - crease.at / crease.lean;
  };
  expect(hinge(10)).toBeCloseTo(300, 5);
  expect(hinge(60)).toBeCloseTo(300, 5);
  // The folded corner grows with the travel, never in a jump.
  let last = 0;
  for (let travel = 2; travel <= 360; travel += 2) {
    const reached = folded({ ...page, travel }, [0, 700])[0];
    expect(reached).toBeGreaterThanOrEqual(last - 0.001);
    expect(reached - last).toBeLessThan(12);
    last = reached;
  }
});

it('follows the finger: pulling up steepens the fold, pulling down eases it', () => {
  const level = foldCrease({ ...page, travel: 150 }).lean;
  const up = foldCrease({ ...page, travel: 150, row: 440 }).lean;
  const down = foldCrease({ ...page, travel: 150, row: 560 }).lean;
  expect(up).toBeGreaterThan(level);
  expect(down).toBeLessThan(level);
  expect(angle(foldCrease({ ...page, travel: 150, row: 100 }).lean)).toBeLessThanOrEqual(
    32.01,
  );
});

it('never jumps, however the finger wanders', () => {
  // Out and back along a wide S, landing at several heights: between two
  // neighbouring finger positions the crease moves little on screen.
  const onPage = (x: number) => Math.max(0, Math.min(360, x));
  let worst = 0;
  for (const landed of [60, 200, 349, 351, 500, 690]) {
    let last: [number, number] | undefined;
    for (let step = 0; step <= 400; step += 1) {
      const t = step / 400;
      const gesture = {
        ...page,
        landed,
        travel: 360 * Math.sin(t * Math.PI),
        row: landed - 240 * Math.sin(t * 2 * Math.PI),
      };
      const now: [number, number] = [
        onPage(creaseX(gesture, 0)),
        onPage(creaseX(gesture, 700)),
      ];
      if (last) {
        worst = Math.max(worst, Math.abs(now[0] - last[0]), Math.abs(now[1] - last[1]));
      }
      last = now;
    }
  }
  // The finger itself moves up to 5px a step here; a far corner swings a
  // little wider than the finger, never in a leap.
  expect(worst).toBeLessThan(16);
});

it('keeps hold of the spine and ends flat against it', () => {
  for (let travel = 0; travel <= 360; travel += 5) {
    for (const row of [40, 350, 500, 690]) {
      const gesture = { ...page, travel, row };
      expect(creaseX(gesture, 0)).toBeLessThanOrEqual(360.001);
      expect(creaseX(gesture, 700)).toBeLessThanOrEqual(360.001);
    }
  }
  const done = { ...page, travel: 360 };
  expect(foldCrease(done).lean).toBeCloseTo(0, 10);
  // Nothing of the old page is left: the uncovered side's window holds it all.
  const reach = foldReach(done);
  for (const corner of corners(done)) {
    const [x, y] = inWindow(done, corner);
    expect(x).toBeGreaterThanOrEqual(-0.001);
    expect(x).toBeLessThanOrEqual(reach + 0.001);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(2 * reach);
  }
  // The whole sheet now lies on the far side of the spine.
  for (const corner of corners(done)) {
    expect(folded(done, corner)[0]).toBeGreaterThanOrEqual(360 - 0.001);
  }
  expect(foldLayers(done).lift).toBe(0);
});

it('lays one window on each side of the crease, edge to edge', () => {
  const gesture = { ...page, travel: 140, row: 470 };
  const { bared, cover } = foldLayers(gesture);
  const reach = foldReach(gesture);
  const crease = foldCrease(gesture);
  const beyond = ([x, y]: Point) => x - (crease.at + (y - crease.row) * crease.lean);
  for (const along of [0, reach / 2, reach, 2 * reach]) {
    // The two boxes meet on the crease, all the way along it.
    const edge = transformPoint(bared, [reach, along]);
    expect(beyond(edge)).toBeCloseTo(0, 6);
    expect(near(edge, transformPoint(cover, [0, along]))).toBeLessThan(1e-6);
    // One reaches toward the outer edge, the other toward the spine.
    expect(beyond(transformPoint(bared, [0, along]))).toBeLessThan(-reach * 0.9);
    expect(beyond(transformPoint(cover, [reach, along]))).toBeGreaterThan(reach * 0.9);
  }
  // Where the finger is, is the middle of both.
  expect(near(transformPoint(bared, [reach, reach]), [140, 470])).toBeLessThan(1e-6);
});

it('covers the whole screen from wherever the crease runs', () => {
  for (const scrolled of [page, { ...page, height: 2400, top: 900, bottom: 1600 }]) {
    for (const travel of [0, 30, 180, 360]) {
      for (const row of [scrolled.top + 20, scrolled.bottom - 20]) {
        const gesture = { ...scrolled, travel, row, landed: row };
        const reach = foldReach(gesture);
        for (const corner of corners(gesture)) {
          // In the window's own measure the two boxes lie side by side.
          const [x, y] = inWindow(gesture, corner);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(2 * reach);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(2 * reach);
        }
      }
    }
  }
});

it('leaves the page beneath exactly where it lies', () => {
  for (const mirrored of [false, true]) {
    const layers = foldLayers({ ...page, travel: 200, row: 120, landed: 150 }, mirrored);
    for (const point of [
      [0, 0],
      [360, 700],
      [123, 456],
    ] as Point[]) {
      expect(
        near(transformPoint(layers.bared, transformPoint(layers.stage, point)), point),
      ).toBeLessThan(1e-6);
    }
  }
});

it('folds the sheet without stretching it', () => {
  const gesture = { ...page, travel: 140, row: 470 };
  const layers = foldLayers(gesture);
  const crease = foldCrease(gesture);
  // The back of the sheet is the page seen in a mirror: turned over, same size.
  expect(determinant(layers.flap)).toBeCloseTo(-1, 10);
  expect(determinant(layers.cover)).toBeCloseTo(1, 10);
  // A point on the crease stays put; the outer edge lands as far past the
  // crease as it was short of it.
  const onCrease: Point = [creaseX(gesture, 300), 300];
  expect(near(folded(gesture, onCrease), onCrease)).toBeLessThan(1e-6);
  const edge: Point = [0, 470];
  const landed = folded(gesture, edge);
  expect(near(landed, [140, 470])).toBeCloseTo(near(edge, [140, 470]), 6);
  expect(landed[0]).toBeGreaterThan(crease.at + (landed[1] - crease.row) * crease.lean);
  expect(layers.lift).toBe(1);
});

it('only reads the part of the page that is on screen', () => {
  // A long page scrolled down: the fold hinges inside the screen, not on a
  // corner far below it.
  const scrolled = { ...page, height: 2400, top: 900, bottom: 1600, landed: 1400 };
  const crease = foldCrease({ ...scrolled, travel: 60, row: 1400 });
  expect(crease.lean).toBeCloseTo(0.3, 5);
  expect(creaseX({ ...scrolled, travel: 60, row: 1400 }, 1600)).toBeCloseTo(120, 5);
});

it('draws only the stretch of a long page that can come into view', () => {
  const scrolled = { ...page, height: 2400, top: 900, bottom: 1600, landed: 1400 };
  const reach = foldReach(scrolled);
  expect(reach).toBeGreaterThan(Math.hypot(360, 700));
  expect(reach).toBeLessThan(Math.hypot(360, 700) + 60);
  const stretch = foldedStretch(scrolled);
  expect(stretch.top).toBeLessThanOrEqual(900 - reach + 1);
  expect(stretch.top).toBeGreaterThanOrEqual(0);
  expect(stretch.bottom).toBe(2400);
  // A short page is drawn whole.
  expect(foldedStretch(page)).toEqual({ top: 0, bottom: 700 });
  // The sheet's back is laid from the top of that stretch, not of the page.
  const gesture = { ...scrolled, travel: 150, row: 1400 };
  const onCrease: Point = [creaseX(gesture, 1300), 1300];
  expect(near(folded(gesture, onCrease), onCrease)).toBeLessThan(1e-6);
});

it('mirrors for the page whose outer edge is on the right', () => {
  const gesture = { ...page, travel: 100 };
  const plain = foldLayers(gesture);
  const mirrored = foldLayers(gesture, true);
  const flipped = ([x, y]: Point): Point => [360 - x, y];
  for (const point of [
    [0, 0],
    [50, 900],
    [400, 400],
  ] as Point[]) {
    expect(
      near(
        transformPoint(mirrored.bared, point),
        flipped(transformPoint(plain.bared, point)),
      ),
    ).toBeLessThan(1e-6);
    expect(
      near(
        transformPoint(mirrored.cover, point),
        flipped(transformPoint(plain.cover, point)),
      ),
    ).toBeLessThan(1e-6);
  }
  // The sheet's back turns with its window, so it needs no mirror of its own.
  expect(mirrored.flap).toEqual(plain.flap);
  expect(mirrored.lift).toBe(plain.lift);
  expect(
    near(folded(gesture, [0, 500], true), flipped(folded(gesture, [0, 500]))),
  ).toBeLessThan(1e-6);
});

it('writes a transform as CSS', () => {
  expect(cssMatrix([1, 0, 0, 1, 0, 0])).toBe('matrix(1, 0, 0, 1, 0, 0)');
  expect(cssMatrix([0.12345678, -0.5, 0.5, 1e-9, 12.345, -0.001])).toBe(
    'matrix(0.123457, -0.5, 0.5, 0, 12.35, 0)',
  );
});
