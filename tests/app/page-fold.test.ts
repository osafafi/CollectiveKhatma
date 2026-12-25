import { expect, it } from 'vitest';
import {
  clipPathOf,
  foldAt,
  foldCrease,
  mirrorFold,
  stripTransformOf,
  type FoldGesture,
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
function area(shape: Point[]): number {
  let sum = 0;
  shape.forEach(([x, y], index) => {
    const [nextX, nextY] = shape[(index + 1) % shape.length]!;
    sum += x * nextY - nextX * y;
  });
  return Math.abs(sum) / 2;
}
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
  expect(foldAt(page).flap).toEqual([]);
  expect(foldAt(page).bared).toEqual([]);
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
    const folded = area(foldAt({ ...page, travel }).flap);
    expect(folded).toBeGreaterThanOrEqual(last);
    expect(folded - last).toBeLessThan(2 * 2 * 700);
    last = folded;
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
  const done = foldAt({ ...page, travel: 360 });
  expect(foldCrease({ ...page, travel: 360 }).lean).toBeCloseTo(0, 10);
  expect(done.flat).toEqual([]);
  expect(clipPathOf(done.flat)).toBe('inset(50%)');
  // The whole sheet now lies on the far side of the spine.
  expect(done.flap.every(([x]) => x >= 360)).toBe(true);
  expect(done.lift).toBe(0);
});

it('folds the sheet without stretching it', () => {
  const gesture = { ...page, travel: 140, row: 470 };
  const fold = foldAt(gesture);
  const crease = foldCrease(gesture);
  // As much paper in the flap as the crease has taken off the page.
  let lifted = 0;
  for (let y = 0.25; y < 700; y += 0.5) {
    lifted += 0.5 * Math.max(0, Math.min(360, creaseX(gesture, y)));
  }
  expect(area(fold.flap)).toBeGreaterThan(40_000);
  expect(Math.abs(area(fold.flap) - lifted)).toBeLessThan(5);
  // The flap lies on the spine side of the crease, mirrored across it.
  for (const [x, y] of fold.flap) {
    expect(x).toBeGreaterThanOrEqual(crease.at + (y - crease.row) * crease.lean - 0.001);
  }
  expect(fold.span).toBeGreaterThan(100);
  expect(fold.lift).toBe(1);
  // The crease line points into the flap, the free edge out of it.
  expect(fold.crease.toward[0]).toBeGreaterThan(0.8);
  expect(Math.hypot(...fold.crease.toward)).toBeCloseTo(1, 6);
  expect(fold.edge.toward[0]).toBeGreaterThan(0.5);
  expect(Math.hypot(...fold.edge.toward)).toBeCloseTo(1, 6);
});

it('only reads the part of the page that is on screen', () => {
  // A long page scrolled down: the fold hinges inside the screen, not on a
  // corner far below it.
  const scrolled = { ...page, height: 2400, top: 900, bottom: 1600, landed: 1400 };
  const crease = foldCrease({ ...scrolled, travel: 60, row: 1400 });
  expect(crease.lean).toBeCloseTo(0.3, 5);
  expect(creaseX({ ...scrolled, travel: 60, row: 1400 }, 1600)).toBeCloseTo(120, 5);
});

it('mirrors for the page whose outer edge is on the right', () => {
  const fold = foldAt({ ...page, travel: 100 });
  const mirrored = mirrorFold(fold, 360);
  expect(mirrored.flap).toEqual(fold.flap.map(([x, y]) => [360 - x, y]));
  expect(mirrored.crease.toward[0]).toBeCloseTo(-fold.crease.toward[0], 10);
  expect(mirrored.crease.toward[1]).toBeCloseTo(fold.crease.toward[1], 10);
  expect(mirrored.span).toBe(fold.span);
});

it('writes shapes and lines as CSS', () => {
  expect(
    clipPathOf(
      [
        [0, 10],
        [20.04, 10],
        [0, 30.26],
      ],
      10,
    ),
  ).toBe('polygon(0px 0px, 20px 0px, 0px 20.3px)');
  expect(stripTransformOf({ at: [12.34, 56], toward: [1, 0] })).toBe(
    'translate3d(12.3px, 56px, 0) rotate(0rad)',
  );
  expect(stripTransformOf({ at: [0, 0], toward: [0, 1] })).toBe(
    'translate3d(0px, 0px, 0) rotate(1.5708rad)',
  );
});
