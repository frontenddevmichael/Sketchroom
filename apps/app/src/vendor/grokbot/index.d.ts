import { a as GrokBotTheme, b as GrokBotShape, c as GrokBotExpression, d as GrokBotState, V as Vec2 } from './engine-BPBQM2Fu.js';
export { G as GrokBot, e as GrokBotInit, f as GrokBotOptions, S as SpinOptions } from './engine-BPBQM2Fu.js';

/** Default light-surface palette. */
declare const lightTheme: GrokBotTheme;
/** Dark-surface palette. */
declare const darkTheme: GrokBotTheme;
/** Merges a partial palette onto a base one. */
declare function resolveTheme(patch?: Partial<GrokBotTheme> | null, base?: GrokBotTheme): GrokBotTheme;

interface ShapeData {
    /** Face origin offset from the body center, in face units. */
    faceX: number;
    faceY: number;
    /** Face geometry correction applied to every eye point. */
    faceScaleX: number;
    faceScaleY: number;
    /** Extra eye size multiplier for this silhouette. */
    eyeScale: number;
    /** Whether the body squashes horizontally while the head turns. */
    squashOnTurn: boolean;
    /** CSS `border-radius` shorthand describing the silhouette. */
    radius: string;
    /** Body box aspect against the 210-unit square. */
    aspectX: number;
    aspectY: number;
}
declare const shapeData: Record<GrokBotShape, ShapeData>;
/** Every shape name, in declaration order. */
declare const shapeNames: GrokBotShape[];

/** Inclusive millisecond range a timer picks uniformly from. */
interface Cadence {
    min: number;
    max: number;
}
interface StateData {
    /** Expression pool. The first entry is the state's resting face. */
    expressions: readonly GrokBotExpression[];
    /** How often the pool is re-sampled while `autoExpression` is on. */
    expressionCadence: Cadence;
    /** How often an automatic blink fires, or `null` for a state that never blinks. */
    blinkCadence: Cadence | null;
}
declare const stateData: Record<GrokBotState, StateData>;
/** Every state name, in declaration order. */
declare const stateNames: GrokBotState[];

declare const EXPRESSION_COUNT = 25;
declare const EYE_COUNT = 2;
declare const RING_POINTS = 48;
declare const expressionRings: readonly (readonly number[])[][];

/** Center of the face coordinate space. */
declare const FACE_CENTER = 114.2705;
/** Width of the body box in face units. */
declare const BODY_WIDTH = 228.541;
/** Side of the square view box the avatar is drawn into. */
declare const VIEW_BOX_SIZE = 259;
/** Padding between the view box edge and the body box. */
declare const VIEW_BOX_INSET = 15;
declare function clamp(value: number, minimum: number, maximum: number): number;
/** Mean of a flat `[x0, y0, x1, y1, ...]` ring. */
declare function ringCentroid(ring: readonly number[]): Vec2;
/** Maps normalized gaze in [-1, 1] to a face-space offset of about ±13.2 × ±8.4. */
declare function mapNormalizedGaze(gaze: Vec2): Vec2;
/** One elliptical corner radius. */
interface CornerRadius {
    x: number;
    y: number;
}
/**
 * Parses a CSS `border-radius` shorthand into four elliptical corner radii
 * ordered top-left, top-right, bottom-right, bottom-left, then applies the CSS
 * overlap clamp so adjacent radii never exceed the box.
 */
declare function parseBorderRadius(css: string, width: number, height: number): CornerRadius[];
/** Body box and corner radii for a silhouette, in face units. */
interface BodyBox {
    left: number;
    top: number;
    width: number;
    height: number;
    radii: CornerRadius[];
}
declare function bodyBoxFor(shape: ShapeData): BodyBox;
/** Result of projecting one eye onto the head sphere. */
interface ProjectedEye {
    center: Vec2;
    scaleX: number;
    scaleY: number;
    visible: boolean;
}
/**
 * Maps an eye centroid onto the head sphere: its horizontal offset becomes a
 * longitude, the turn rotates it, and the cosine of the result both narrows the
 * eye and hides it once it passes behind the head.
 */
declare function projectEye(params: {
    centroid: Vec2;
    origin: Vec2;
    radius: number;
    turn: number;
    gaze: Vec2;
    scale: number;
    blinkScale: number;
}): ProjectedEye;

/**
 * Solves a CSS-style unit cubic Bezier, the same curve family Flutter's
 * `Cubic` uses. Newton-Raphson with a bisection fallback, matching the
 * tolerance Flutter applies (1e-6).
 */
declare function cubicBezier(x1: number, y1: number, x2: number, y2: number): (input: number) => number;
/** Flutter's `Curves.easeInOutCubic`. */
declare const easeInOutCubic: (input: number) => number;

/**
 * The slice of `CanvasRenderingContext2D` the painter actually uses.
 *
 * Declaring it structurally keeps the painter runnable against a recording
 * stub in tests and against an `OffscreenCanvas` context in a worker, with no
 * DOM types required.
 */
interface Canvas2DLike {
    save(): void;
    restore(): void;
    translate(x: number, y: number): void;
    scale(x: number, y: number): void;
    beginPath(): void;
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    closePath(): void;
    ellipse(x: number, y: number, radiusX: number, radiusY: number, rotation: number, startAngle: number, endAngle: number): void;
    arc(x: number, y: number, radius: number, startAngle: number, endAngle: number): void;
    fill(): void;
    stroke(): void;
    clip(): void;
    clearRect(x: number, y: number, width: number, height: number): void;
    fillStyle: string | CanvasGradient | CanvasPattern;
    strokeStyle: string | CanvasGradient | CanvasPattern;
    lineWidth: number;
}
/**
 * Traces a rounded rectangle with independent elliptical corners.
 *
 * Written out with `ellipse` arcs rather than `ctx.roundRect` so the geometry
 * matches Flutter's `RRect` exactly and so the painter keeps working on the
 * ~2022 Safari and Firefox builds that predate `roundRect`.
 */
declare function traceRoundRect(ctx: Canvas2DLike, left: number, top: number, width: number, height: number, radii: CornerRadius[]): void;
/** Everything one frame needs, already resolved by the engine. */
interface PaintFrame {
    /** Two eyes, each a flat `[x0, y0, ...]` ring of 48 points. */
    rings: readonly (readonly number[])[];
    shape: ShapeData;
    gaze: Vec2;
    /** Base turn plus any active spin, in radians. */
    turn: number;
    eyeScale: number;
    blinkScale: number;
    flipX: boolean;
    emphasis: boolean;
    showGuides: boolean;
    theme: GrokBotTheme;
}
/**
 * Paints one frame into `ctx`, in CSS pixels. The caller owns the device pixel
 * ratio transform and any clearing of the surface.
 */
declare function paintGrokBot(ctx: Canvas2DLike, frame: PaintFrame, width: number, height: number): void;

/** Every expression index, for building pickers. */
declare const expressionIndexes: GrokBotExpression[];

export { BODY_WIDTH, type BodyBox, type Cadence, type Canvas2DLike, type CornerRadius, EXPRESSION_COUNT, EYE_COUNT, FACE_CENTER, GrokBotExpression, GrokBotShape, GrokBotState, GrokBotTheme, type PaintFrame, type ProjectedEye, RING_POINTS, type ShapeData, type StateData, VIEW_BOX_INSET, VIEW_BOX_SIZE, Vec2, bodyBoxFor, clamp, cubicBezier, darkTheme, easeInOutCubic, expressionIndexes, expressionRings, lightTheme, mapNormalizedGaze, paintGrokBot, parseBorderRadius, projectEye, resolveTheme, ringCentroid, shapeData, shapeNames, stateData, stateNames, traceRoundRect };
