/**
 * The shape of a page being turned from its outer edge: where the crease runs,
 * and where that puts the few layers the fold is drawn with. Pure geometry in
 * the page frame's own pixels (x to the right, y down), so it runs without a
 * browser.
 *
 * The fold is drawn by moving layers, never by redrawing them: the open page
 * stays as it is, a window laid along the crease shows the page beneath on the
 * uncovered side, and a second window shows the back of the sheet on the side
 * it still covers. Each frame changes four transforms and nothing else, which
 * a phone does without painting the text again.
 *
 * Everything is worked out for a sheet whose outer edge is at x = 0 and whose
 * spine is at x = `width`; `foldLayers` mirrors the result for the other page.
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

/**
 * A transform as CSS writes it in `matrix(a, b, c, d, e, f)`:
 * x' = a·x + c·y + e and y' = b·x + d·y + f.
 */
export type Matrix = readonly [number, number, number, number, number, number];

/**
 * Where the fold's layers go for one position of the finger. Every layer
 * starts at the frame's top left corner and turns about that corner.
 */
export interface FoldLayers {
  /**
   * The window over the uncovered side: a box `foldReach` wide and twice that
   * tall, laid with one long edge on the crease.
   */
  bared: Matrix;
  /** Undoes `bared`, so the page drawn inside that window stays where it is. */
  stage: Matrix;
  /** The same box on the other side of the crease, where the flap lies. */
  cover: Matrix;
  /**
   * Lays the back of the sheet inside `cover`, mirrored across the crease.
   * The sheet is the page's width and as tall as `foldedStretch`.
   */
  flap: Matrix;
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
/** The windows reach a little past the screen's diagonal. */
const REACH_SLACK_PX = 48;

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

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
/** Left becomes right. */
const FLIP: Matrix = [-1, 0, 0, 1, 0, 0];
const move = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y];
const turn = (angle: number): Matrix => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [cos, sin, -sin, cos, 0, 0];
};

/** Two transforms as one: `second` happens first, as in a CSS transform list. */
function after(first: Matrix, second: Matrix): Matrix {
  return [
    first[0] * second[0] + first[2] * second[1],
    first[1] * second[0] + first[3] * second[1],
    first[0] * second[2] + first[2] * second[3],
    first[1] * second[2] + first[3] * second[3],
    first[0] * second[4] + first[2] * second[5] + first[4],
    first[1] * second[4] + first[3] * second[5] + first[5],
  ];
}

/** A list of transforms as one, written in CSS order: the last happens first. */
const chain = (...steps: Matrix[]): Matrix => steps.reduce(after, IDENTITY);

/** Where a transform puts a point. */
export function transformPoint(matrix: Matrix, [x, y]: Point): Point {
  return [
    matrix[0] * x + matrix[2] * y + matrix[4],
    matrix[1] * x + matrix[3] * y + matrix[5],
  ];
}

/**
 * How far a window reaches from the crease, and half its length along it:
 * enough to cover the screen from any point of the crease that is on it.
 */
export function foldReach(gesture: FoldGesture): number {
  return (
    Math.ceil(Math.hypot(gesture.width, gesture.bottom - gesture.top)) + REACH_SLACK_PX
  );
}

/**
 * The stretch of the sheet's height that can come into view once folded. A
 * fold moves nothing further than the windows reach, so the rest of a long
 * page is never drawn.
 */
export function foldedStretch(gesture: FoldGesture): { top: number; bottom: number } {
  const reach = foldReach(gesture);
  return {
    top: Math.max(0, Math.floor(gesture.top - reach)),
    bottom: Math.min(gesture.height, Math.ceil(gesture.bottom + reach)),
  };
}

/**
 * Everything there is to draw for one position of the finger. `mirrored` is
 * the page whose outer edge is on the right: going back from a right-hand
 * page is the same fold seen in a mirror.
 */
export function foldLayers(gesture: FoldGesture, mirrored = false): FoldLayers {
  const crease = foldCrease(gesture);
  const { width } = gesture;
  const reach = foldReach(gesture);
  const travel = clamp(gesture.travel, 0, width);
  // A frame of its own for the crease: it starts where the crease crosses the
  // finger's row, runs down along the crease, and points across it to the
  // spine. `onCrease` reads a point of that frame on the page; `offCrease`
  // goes the other way.
  const lean = -Math.atan(crease.lean);
  const onCrease = chain(move(crease.at, crease.row), turn(lean));
  const offCrease = chain(turn(-lean), move(-crease.at, -crease.row));
  const side = mirrored ? chain(move(width, 0), FLIP) : IDENTITY;
  return {
    bared: chain(side, onCrease, move(-reach, -reach)),
    stage: chain(move(reach, reach), offCrease, side),
    cover: chain(side, onCrease, move(0, -reach)),
    flap: chain(move(0, reach), FLIP, offCrease, move(0, foldedStretch(gesture).top)),
    lift: smoothstep(0, LIFT_PX, travel) * smoothstep(0, LIFT_PX * 1.6, width - travel),
  };
}

const rounded = (value: number, digits: number) => {
  const text = value.toFixed(digits);
  // No "-0", and no trailing zeros to send to the page every frame.
  return String(Number(text) === 0 ? 0 : Number(text));
};

/** A transform as a CSS `transform` value. */
export function cssMatrix(matrix: Matrix): string {
  const [a, b, c, d, e, f] = matrix;
  return `matrix(${[a, b, c, d].map((value) => rounded(value, 6)).join(', ')}, ${rounded(e, 2)}, ${rounded(f, 2)})`;
}
