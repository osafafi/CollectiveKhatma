/**
 * The shape of a page being turned from its outer edge: where the crease runs
 * and what that leaves of the sheet. Pure geometry in the page frame's own
 * pixels (x to the right, y down), so it runs without a browser.
 *
 * Everything is worked out for a sheet whose outer edge is at x = 0 and whose
 * spine is at x = `width`; `mirrorFold` flips the result for the other page.
 */
export type Point = readonly [number, number];

/** What the finger has done so far, measured on the page. */
export interface FoldGesture {
  /** The page's width: the outer edge and the spine are this far apart. */
  width: number;
  /** The page's full height; it may run past the screen. */
  height: number;
  /** The stretch of the page that is on screen. */
  top: number;
  bottom: number;
  /** How far the finger has carried the sheet toward the spine. */
  travel: number;
  /** The height at which the finger landed: it picks the corner that lifts. */
  landed: number;
  /** The finger's height now. */
  row: number;
}

/** The crease: a straight line through `(at, row)`. */
export interface Crease {
  at: number;
  row: number;
  /** Sideways drift per pixel down: positive when the bottom corner leads. */
  lean: number;
}

/** A line to draw shading along: a point on it and the unit vector across it. */
export interface FoldLine {
  at: Point;
  toward: Point;
}

export interface Fold {
  /** What still lies flat of the turning page. */
  flat: Point[];
  /** The part of the page beneath that the fold has uncovered. */
  bared: Point[];
  /** The back of the sheet, lying folded over the page. */
  flap: Point[];
  /** The crease, pointing into the flap. */
  crease: FoldLine;
  /** The sheet's free edge, pointing out of the flap. */
  edge: FoldLine;
  /** How far the flap reaches from the crease, at its widest. */
  span: number;
  /** 0 when the sheet lies flat on either side, 1 when it stands clear. */
  lift: number;
}

/** A sheet lifted by its corner folds at about this angle on its own. */
const NATURAL_LEAN = Math.tan((20 * Math.PI) / 180);
/** However the finger steers, the crease leans no further than this. */
const MOST_LEAN = Math.tan((32 * Math.PI) / 180);
/**
 * The finger's path steers the crease, but a far corner swings wide on a
 * short lever: the steering comes in gently over this stretch of travel.
 */
const STEER_FROM_PX = 20;
const STEER_FULL_PX = 160;
/** From this share of the way across, the crease straightens toward the spine. */
const STRAIGHTEN_FROM = 0.42;
/** The shading reaches full strength over this travel, and fades out the same. */
const LIFT_PX = 56;
/** Far enough past the page to cover any leaf drawn over it. */
const BEYOND_PX = 6000;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

function smoothstep(from: number, to: number, value: number): number {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Where the crease runs. It crosses the finger's row as far in as the finger
 * has travelled, and leans so the corner nearer to where the finger landed
 * leads: no sheet folds square. The finger's own path then steers it, the way
 * a held corner does (the fold stays square to the pull), and it straightens
 * as it nears the spine, where the whole sheet has to come over.
 *
 * Two limits keep it a sheet of paper: the leading corner is never further
 * ahead than the finger has travelled (so the fold opens from nothing, hinged
 * on a point of the outer edge), and it never passes the spine.
 */
export function foldCrease(gesture: FoldGesture): Crease {
  const { width, top, bottom } = gesture;
  const travel = clamp(gesture.travel, 0, width);
  const row = clamp(gesture.row, top, bottom);
  const landed = clamp(gesture.landed, top, bottom);
  const natural = landed >= (top + bottom) / 2 ? NATURAL_LEAN : -NATURAL_LEAN;
  const steered =
    ((landed - row) / (2 * Math.max(travel, STEER_FROM_PX))) *
    smoothstep(STEER_FROM_PX, STEER_FULL_PX, travel);
  let lean = clamp(natural + steered, -MOST_LEAN, MOST_LEAN);
  lean *= 1 - smoothstep(STRAIGHTEN_FROM, 1, width > 0 ? travel / width : 1);
  const ahead = lean > 0 ? bottom - row : row - top;
  if (ahead > 0) {
    const most = Math.min(travel, width - travel) / ahead;
    lean = clamp(lean, -most, most);
  }
  return { at: travel, row, lean };
}

/** Positive on the spine's side of the crease, negative on the folded side. */
const beyond = (crease: Crease, [x, y]: Point) =>
  x - (crease.at + (y - crease.row) * crease.lean);

/** The part of a convex shape on one side of the crease. */
function cut(shape: Point[], crease: Crease, folded: boolean): Point[] {
  const sign = folded ? -1 : 1;
  const kept: Point[] = [];
  shape.forEach((point, index) => {
    const next = shape[(index + 1) % shape.length]!;
    const here = sign * beyond(crease, point);
    const there = sign * beyond(crease, next);
    if (here >= 0) kept.push(point);
    if (here >= 0 !== there >= 0) {
      const t = here / (here - there);
      kept.push([
        point[0] + (next[0] - point[0]) * t,
        point[1] + (next[1] - point[1]) * t,
      ]);
    }
  });
  return area(kept) < 0.5 ? [] : kept;
}

function area(shape: Point[]): number {
  let sum = 0;
  shape.forEach(([x, y], index) => {
    const [nextX, nextY] = shape[(index + 1) % shape.length]!;
    sum += x * nextY - nextX * y;
  });
  return Math.abs(sum) / 2;
}

/** The crease as a point and a unit vector along it. */
function along(crease: Crease): { origin: Point; unit: Point } {
  const length = Math.hypot(crease.lean, 1);
  return { origin: [crease.at, crease.row], unit: [crease.lean / length, 1 / length] };
}

function reflectPoint(crease: Crease, [x, y]: Point): Point {
  const { origin, unit } = along(crease);
  const dot = (x - origin[0]) * unit[0] + (y - origin[1]) * unit[1];
  return [2 * (origin[0] + dot * unit[0]) - x, 2 * (origin[1] + dot * unit[1]) - y];
}

function reflectVector(crease: Crease, [x, y]: Point): Point {
  const { unit } = along(crease);
  const dot = x * unit[0] + y * unit[1];
  return [2 * dot * unit[0] - x, 2 * dot * unit[1] - y];
}

const rect = (left: number, top: number, right: number, bottom: number): Point[] => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
];

/** Everything there is to draw for one position of the finger. */
export function foldAt(gesture: FoldGesture): Fold {
  const crease = foldCrease(gesture);
  const { width, height, top, bottom } = gesture;
  // The leaves under the fold are clipped well past their own edges: a page
  // beneath may be taller or sit lower than the one being turned.
  const tall = rect(0, -BEYOND_PX, width, height + BEYOND_PX);
  const folded = cut(rect(0, 0, width, height), crease, true);
  const { unit } = along(crease);
  const middle = (top + bottom) / 2;
  const reach = folded.reduce(
    (most, point) => Math.max(most, -beyond(crease, point) * unit[1]),
    0,
  );
  const travel = clamp(gesture.travel, 0, width);
  return {
    flat: cut(tall, crease, false),
    bared: cut(tall, crease, true),
    flap: folded.map((point) => reflectPoint(crease, point)),
    crease: {
      at: [crease.at + (middle - crease.row) * crease.lean, middle],
      toward: [unit[1], -unit[0]],
    },
    edge: {
      at: reflectPoint(crease, [0, middle]),
      toward: reflectVector(crease, [-1, 0]),
    },
    span: reach,
    lift: smoothstep(0, LIFT_PX, travel) * smoothstep(0, LIFT_PX * 1.6, width - travel),
  };
}

/** The same fold for the page whose outer edge is on the right. */
export function mirrorFold(fold: Fold, width: number): Fold {
  const point = ([x, y]: Point): Point => [width - x, y];
  const vector = ([x, y]: Point): Point => [-x, y];
  const line = (source: FoldLine): FoldLine => ({
    at: point(source.at),
    toward: vector(source.toward),
  });
  return {
    ...fold,
    flat: fold.flat.map(point),
    bared: fold.bared.map(point),
    flap: fold.flap.map(point),
    crease: line(fold.crease),
    edge: line(fold.edge),
  };
}

const px = (value: number) => `${Math.round(value * 10) / 10}px`;

/** A shape as a CSS `clip-path`, for an element that starts `down` px lower. */
export function clipPathOf(shape: Point[], down = 0): string {
  // Nothing left to show: a clip with no area.
  if (shape.length < 3) return 'inset(50%)';
  return `polygon(${shape.map(([x, y]) => `${px(x)} ${px(y - down)}`).join(', ')})`;
}

/**
 * The transform that lays a strip along a line. The strip is centred on the
 * frame's top left corner; its own x axis ends up pointing `toward`.
 */
export function stripTransformOf({ at, toward }: FoldLine): string {
  const turn = Math.round(Math.atan2(toward[1], toward[0]) * 1e4) / 1e4;
  return `translate3d(${px(at[0])}, ${px(at[1])}, 0) rotate(${turn}rad)`;
}
