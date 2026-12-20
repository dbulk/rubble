import { BRICK_HEIGHT, BRICK_WIDTH } from './bricks.ts';
import { RESOLUTION, makeCanvas } from './canvas.ts';
import { BALL_SIZE, LONG_PADDLE_WIDTH, PADDLE_HEIGHT, PADDLE_WIDTH, SHORT_PADDLE_WIDTH } from './game.ts';
import { seeded, type Random } from './random.ts';

type Point = readonly [x: number, y: number];
type Line = readonly Point[];
interface Colors { face: string, light: string, dark: string }

/** Everything here is drawn once at the start, then stamped onto the field */
export interface Sprites {
  /** By strength, then variant, then hits taken */
  bricks: Record<number, HTMLCanvasElement[][]>
  /** By strength, to fill chunks with */
  stone: Record<number, CanvasPattern>
  /** By strength, a soft round puff */
  dust: Record<number, HTMLCanvasElement>
  /** By width */
  paddles: Record<number, HTMLCanvasElement>
  /** The surface turns as the ball rolls, under shading that stays put */
  ball: { surface: HTMLCanvasElement, heavy: HTMLCanvasElement, shading: HTMLCanvasElement }
}

export const VARIANTS = 6; // of each kind of brick, so a wall doesn't look stamped
export const DUST_SIZE = 32;

// By strength: sandstone, slate, granite, greenstone, basalt with fire in it
export const STONE: Record<number, Colors> = {
  1: { face: '#c9a26b', light: '#ebcf9f', dark: '#7f5c30' },
  2: { face: '#7d8fa3', light: '#b4c4d4', dark: '#45556a' },
  3: { face: '#5d5566', light: '#948aa0', dark: '#2a2630' },
  4: { face: '#2f7a5f', light: '#8fd6b4', dark: '#12402f' },
  5: { face: '#332c31', light: '#d9683a', dark: '#120e12' }
};
const STRENGTHS = Object.keys(STONE).map(Number);

// Across a brick from 0 to 1. The first hit shows the first crack with its branches, and so on.
const CRACKS: ReadonlyArray<readonly Line[]> = [
  [[[0.3, 0], [0.38, 0.35], [0.28, 0.6], [0.42, 1]], [[0.38, 0.35], [0.5, 0.5], [0.55, 0.72]], [[0.28, 0.6], [0.12, 0.72]]],
  [[[1, 0.3], [0.8, 0.45], [0.66, 0.35], [0.38, 0.5], [0, 0.35]], [[0.8, 0.45], [0.74, 0.75], [0.8, 1]], [[0.66, 0.35], [0.62, 0]]],
  [[[0.12, 1], [0.18, 0.7], [0.1, 0.4], [0.16, 0]], [[0.18, 0.7], [0.34, 0.8]]],
  [[[0.9, 0], [0.86, 0.3], [0.94, 0.6], [0.88, 1]], [[0.86, 0.3], [0.7, 0.15]], [[0.94, 0.6], [1, 0.66]]]
];

function trace (context: CanvasRenderingContext2D, line: Line): void {
  context.beginPath();
  line.forEach(([x, y]) => { context.lineTo(x, y); });
}

/** Bare stone, the size of a brick */
function drawStone (strength: number, random: Random): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(BRICK_WIDTH, BRICK_HEIGHT);
  const { face, light, dark } = STONE[strength];
  const between = (min: number, max: number): number => min + random() * (max - min);
  const either = (): string => random() < 0.5 ? light : dark;
  context.fillStyle = face;
  context.fillRect(0, 0, BRICK_WIDTH, BRICK_HEIGHT);

  if (strength === 1) { // sandstone: wavy layers
    for (let y = 0; y < BRICK_HEIGHT; y += between(2, 5)) {
      const phase = between(0, 6);
      context.beginPath();
      for (let x = 0; x <= BRICK_WIDTH; x += 5) {
        context.lineTo(x, y + Math.sin(x / 9 + phase));
      }
      context.globalAlpha = between(0.12, 0.4);
      context.lineWidth = between(0.5, 2);
      context.strokeStyle = either();
      context.stroke();
    }
  } else if (strength === 2) { // slate: thin splits, all at a slant
    for (let i = 0; i < 16; i++) {
      const x = between(-10, BRICK_WIDTH);
      const y = between(0, BRICK_HEIGHT);
      const length = between(8, 30);
      trace(context, [[x, y], [x + length * 0.5, y - length * 0.1], [x + length, y - length * 0.24]]);
      context.globalAlpha = between(0.15, 0.5);
      context.lineWidth = between(0.4, 1.4);
      context.strokeStyle = either();
      context.stroke();
    }
  } else if (strength === 4) { // greenstone: cloudy swirls
    for (let i = 0; i < 14; i++) {
      context.beginPath();
      context.ellipse(between(0, BRICK_WIDTH), between(0, BRICK_HEIGHT), between(5, 18), between(2, 7), between(-0.6, 0.2), 0, between(2, 6));
      context.globalAlpha = between(0.12, 0.45);
      context.lineWidth = between(0.6, 3);
      context.strokeStyle = either();
      context.stroke();
    }
  } else if (strength === 5) { // basalt: glowing veins
    for (let i = 0; i < 5; i++) {
      const line: Point[] = [[between(-5, BRICK_WIDTH), between(0, BRICK_HEIGHT)]];
      for (let j = 0; j < 4; j++) {
        const [x, y] = line[j];
        line.push([x + between(3, 10), y + between(-6, 6)]);
      }
      for (const { color, thickness, alpha } of [
        { color: '#ff5a1f', thickness: 2.6, alpha: 0.3 }, { color: '#ffb25c', thickness: 0.8, alpha: 0.9 }
      ]) {
        trace(context, line);
        context.globalAlpha = alpha;
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke();
      }
    }
  } else { // granite: packed crystals
    for (let i = 0; i < 110; i++) {
      const x = between(0, BRICK_WIDTH);
      const y = between(0, BRICK_HEIGHT);
      const size = between(0.7, 2.4);
      trace(context, [[x - size, y], [x, y - size * between(0.4, 1)], [x + size, y + between(-0.5, 0.5)], [x, y + size * 0.8]]);
      context.globalAlpha = between(0.2, 0.6);
      context.fillStyle = random() < 0.15 ? '#b58a94' : either();
      context.fill();
    }
  }
  for (let i = 0; i < 90; i++) { // grain
    context.globalAlpha = between(0.1, 0.45);
    context.fillStyle = either();
    context.fillRect(between(0, BRICK_WIDTH), between(0, BRICK_HEIGHT), 0.6, 0.6);
  }
  return canvas;
}

/** Around a brick, with worn edges and knocked off corners */
function drawOutline (width: number, height: number, random: Random): Point[] {
  const wear = (): number => random() * 0.7;
  const corner = (): number => 0.8 + random() * 2;
  const across = [0.25, 0.5, 0.75];
  return [
    [0, corner()], [corner(), 0], ...across.map((at): Point => [at * width, wear()]),
    [width - corner(), 0], [width, corner()], [width - wear(), height / 2],
    [width, height - corner()], [width - corner(), height], ...across.map((at): Point => [(1 - at) * width, height - wear()]),
    [corner(), height], [0, height - corner()], [wear(), height / 2]
  ];
}

/** Adds a kink to the middle of each stretch */
function roughen (line: Line, random: Random): Point[] {
  return line.flatMap(([x, y], i): Point[] => {
    if (i === 0) {
      return [[x, y]];
    }
    const [fromX, fromY] = line[i - 1];
    return [[(fromX + x) / 2 + random() * 3 - 1.5, (fromY + y) / 2 + random() * 3 - 1.5], [x, y]];
  });
}

/** One brick after each number of hits it can take and still stand */
function drawBrick (strength: number, seed: number): HTMLCanvasElement[] {
  const { light, dark } = STONE[strength];
  const random = seeded(seed);
  const stone = drawStone(strength, random);
  const width = BRICK_WIDTH - 1.5;
  const height = BRICK_HEIGHT - 1.5;
  const outline = drawOutline(width, height, random);
  const tone = random() * 0.24 - 0.12;
  const flipX = random() < 0.5;
  const flipY = random() < 0.5;
  const cracks = CRACKS.map((lines) => lines.map((line) => roughen(
    line.map(([x, y]): Point => [(flipX ? 1 - x : x) * width, (flipY ? 1 - y : y) * height]), random
  )));

  return Array.from({ length: strength }, (_, hits) => {
    const { canvas, context } = makeCanvas(BRICK_WIDTH, BRICK_HEIGHT);
    context.translate(0.75, 0.75);
    context.lineJoin = 'round';
    trace(context, outline);
    context.closePath();
    context.save();
    context.clip();
    context.drawImage(stone, 0, 0, BRICK_WIDTH, BRICK_HEIGHT);
    context.fillStyle = tone > 0 ? '#fff' : '#000';
    context.globalAlpha = Math.abs(tone);
    context.fillRect(0, 0, width, height);

    // Lit from the top left
    const shade = context.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, 'rgb(255 255 255 / 0.16)');
    shade.addColorStop(0.45, 'rgb(0 0 0 / 0)');
    shade.addColorStop(1, 'rgb(0 0 0 / 0.28)');
    context.globalAlpha = 1;
    context.fillStyle = shade;
    context.fillRect(0, 0, width, height);
    for (const { color, offset, thickness } of [
      { color: light, offset: 0.7, thickness: 2 },
      { color: dark, offset: -0.9, thickness: 3 }
    ]) {
      context.save();
      context.translate(offset, offset);
      trace(context, outline);
      context.closePath();
      context.globalAlpha = 0.85;
      context.strokeStyle = color;
      context.lineWidth = thickness;
      context.stroke();
      context.restore();
    }

    for (const lines of cracks.slice(0, hits)) {
      // The far lip of a crack catches the light
      for (const { color, offset } of [{ color: light, offset: 0.8 }, { color: '#15121a', offset: 0 }]) {
        context.strokeStyle = color;
        lines.forEach((line, i) => {
          trace(context, line.map(([x, y]): Point => [x + offset, y + offset]));
          context.lineWidth = i === 0 ? 1.8 : 1;
          context.stroke();
        });
      }
      // and a bite is gone from the edge where it starts
      const [x, y] = lines[0][0];
      context.globalCompositeOperation = 'destination-out';
      trace(context, [[x - 3.5, y - 1], [x - 1, y + 2], [x + 1, y - 2.5], [x + 3.5, y + 0.5], [x, y + 3.5], [x - 3, y + 2]]);
      context.fill();
      context.globalCompositeOperation = 'source-over';
    }
    context.restore();
    return canvas;
  });
}

function drawDust (color: string): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(DUST_SIZE, DUST_SIZE);
  const middle = DUST_SIZE / 2;
  const puff = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  puff.addColorStop(0, color);
  puff.addColorStop(0.4, `${color}99`);
  puff.addColorStop(1, `${color}00`);
  context.fillStyle = puff;
  context.fillRect(0, 0, DUST_SIZE, DUST_SIZE);
  return canvas;
}

/** A painted steel beam, riveted, with warning stripes on the ends */
function drawPaddle (length: number): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(length, PADDLE_HEIGHT);
  const flange = 3.5;
  const plate = 17;
  const bar = (y: number, height: number, top: string, bottom: string): void => {
    const paint = context.createLinearGradient(0, y, 0, y + height);
    paint.addColorStop(0, top);
    paint.addColorStop(1, bottom);
    context.fillStyle = paint;
    context.fillRect(0, y, length, height);
  };
  context.beginPath();
  context.roundRect(0, 0, length, PADDLE_HEIGHT, 1.5);
  context.clip();

  // The web is set back, in the shadow of the top flange
  bar(flange, PADDLE_HEIGHT - 2 * flange, '#7d3610', '#bd5c20');
  context.fillStyle = '#7d3610';
  for (let x = plate + 10.5; x < length - plate; x += 10.25) { // stiffeners
    context.fillRect(x, flange, 1.2, PADDLE_HEIGHT - 2 * flange);
    context.fillStyle = '#d87a3c';
    context.fillRect(x + 1.2, flange, 0.6, PADDLE_HEIGHT - 2 * flange);
    context.fillStyle = '#7d3610';
  }

  for (const left of [0, length - plate]) {
    context.save();
    context.beginPath();
    context.rect(left, flange, plate, PADDLE_HEIGHT - 2 * flange);
    context.clip();
    context.fillStyle = '#f0bd3a';
    context.fillRect(left, 0, plate, PADDLE_HEIGHT);
    context.fillStyle = '#26222a';
    for (let x = left - 6; x < left + plate + 6; x += 7) {
      trace(context, [[x + 5, 2], [x + 8.5, 2], [x + 3.5, 12], [x, 12]]);
      context.fill();
    }
    context.restore();
  }

  bar(0, flange, '#ffb27a', '#dd6f2a');
  bar(PADDLE_HEIGHT - flange, flange, '#ec8240', '#8f4114');
  context.fillStyle = '#ffd9b8';
  context.fillRect(0, 0, length, 0.7);
  for (let x = 5; x < length - 4; x += (length - 10) / Math.round((length - 10) / 10.75)) { // rivets
    for (const y of [flange / 2 + 0.2, PADDLE_HEIGHT - flange / 2]) {
      context.fillStyle = '#7d3610';
      context.beginPath();
      context.arc(x + 0.3, y + 0.3, 1.1, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffd0a6';
      context.beginPath();
      context.arc(x - 0.1, y - 0.1, 0.7, 0, Math.PI * 2);
      context.fill();
    }
  }
  return canvas;
}

/** A wrecking ball of pale steel, to stand out on any background */
function drawBall (): Sprites['ball'] {
  const surface = makeCanvas(BALL_SIZE, BALL_SIZE);
  const heavy = makeCanvas(BALL_SIZE, BALL_SIZE);
  const shading = makeCanvas(BALL_SIZE, BALL_SIZE);
  const radius = BALL_SIZE / 2;
  for (const { context } of [surface, heavy, shading]) {
    context.translate(radius, radius);
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.clip();
  }

  for (const { context, face, light, dark } of [
    { context: surface.context, face: '#dfdfe6', light: '#ffffff', dark: '#8b8b97' },
    { context: heavy.context, face: '#ff8b2e', light: '#ffe08a', dark: '#a8330c' } // red hot
  ]) {
    context.fillStyle = face;
    context.fillRect(-radius, -radius, BALL_SIZE, BALL_SIZE);
    // The seam where its halves were cast together
    for (const { color, y } of [{ color: light, y: 0.8 }, { color: dark, y: 0 }]) {
      context.strokeStyle = color;
      context.lineWidth = 1;
      context.beginPath();
      context.ellipse(0, y, radius, 2.4, 0, 0, Math.PI);
      context.stroke();
    }
    context.fillStyle = dark; // dents
    for (const [x, y, size] of [[-2.6, -2.4, 1.1], [2.4, -3.6, 0.8], [3.2, -0.4, 0.7], [-1.2, 4.8, 0.8]]) {
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.fill();
    }
  }

  const light = shading.context.createRadialGradient(-2.5, -2.8, 0, -1, -1, radius + 1.2);
  light.addColorStop(0, 'rgb(255 255 255 / 0.95)');
  light.addColorStop(0.3, 'rgb(255 255 255 / 0.25)');
  light.addColorStop(0.6, 'rgb(40 40 60 / 0.1)');
  light.addColorStop(1, 'rgb(30 30 50 / 0.65)');
  shading.context.fillStyle = light;
  shading.context.fillRect(-radius, -radius, BALL_SIZE, BALL_SIZE);
  return { surface: surface.canvas, heavy: heavy.canvas, shading: shading.canvas };
}

export function drawSprites (): Sprites {
  const { context } = makeCanvas(1, 1);
  const each = <T> (draw: (strength: number) => T): Record<number, T> =>
    Object.fromEntries(STRENGTHS.map((strength) => [strength, draw(strength)]));
  return {
    bricks: each((strength) => Array.from({ length: VARIANTS }, (_, i) => drawBrick(strength, strength * 100 + i))),
    stone: each((strength) => {
      const pattern = context.createPattern(drawStone(strength, seeded(strength)), 'repeat');
      if (pattern === null) {
        throw new Error('The stone has no size');
      }
      pattern.setTransform(new DOMMatrix().scale(1 / RESOLUTION));
      return pattern;
    }),
    dust: each((strength) => drawDust(STONE[strength].light)),
    paddles: Object.fromEntries([SHORT_PADDLE_WIDTH, PADDLE_WIDTH, LONG_PADDLE_WIDTH].map((width) => [width, drawPaddle(width)])),
    ball: drawBall()
  };
}
