import { POWERUPS, POWERUP_TYPES, type PowerupType } from './powerups.ts';
import { makeCanvas } from './sprites.ts';

export const SIGN_SIZE = 34;

/** SVG paths, on a square from -10 to 10. They stay within about 7 of the middle to fit a diamond. */
const ICONS: Record<PowerupType, { lines?: string, solid?: string }> = {
  long: { lines: 'M-8 0H8M-5 -3.5L-8.5 0L-5 3.5M5 -3.5L8.5 0L5 3.5' },
  short: { lines: 'M-9 0H-2.5M9 0H2.5M-5.5 -3.5L-2 0L-5.5 3.5M5.5 -3.5L2 0L5.5 3.5' },
  // A snail
  slow: { lines: 'M-8 6H5Q8 6 8 2V-3M8 -3L6 -6M8 -3L10 -6M3.5 1A4.5 4.5 0 1 0 -1 5.5M1 1A2 2 0 1 0 -1 3' },
  fast: { solid: 'M2 -9L-6 1.5H-1L-2.5 9L6 -2.5H1Z' },
  extra: { lines: 'M-8 0H0M-4 -4V4M3 -4L6 -6V6' },
  multi: { solid: 'M3 -5A3 3 0 1 1 -3 -5A3 3 0 1 1 3 -5ZM-2 4A3 3 0 1 1 -8 4A3 3 0 1 1 -2 4ZM8 4A3 3 0 1 1 2 4A3 3 0 1 1 8 4Z' },
  magnet: { lines: 'M-5 -7V0A5 5 0 0 0 5 0V-7M-7 -4H-3M3 -4H7' },
  net: { lines: 'M-8 2Q0 8 8 2M-8 -1V6M8 -1V6', solid: 'M3 -4A3 3 0 1 1 -3 -4A3 3 0 1 1 3 -4Z' },
  // A weight, with a ring to lift it by
  heavy: { lines: 'M-2.5 -4A2.8 2.8 0 1 1 2.5 -4', solid: 'M-5 -3.5H5L8 7H-8Z' },
  // A stick with a lit fuse
  dynamite: { lines: 'M1.5 -2.5Q2 -6 5 -6', solid: 'M-1 -4L4 1L-3.5 8.5L-8.5 3.5ZM7 -9.5L8 -7L10.5 -6L8 -5L7 -2.5L6 -5L4 -6L6 -7Z' }
};

/** Good ones are round and blue. Bad ones are orange diamonds, like the signs around roadworks. */
function drawSign (type: PowerupType): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(SIGN_SIZE, SIGN_SIZE);
  const { good } = POWERUPS[type];
  const ink = good ? '#ffffff' : '#1d1a1f';
  const outline = (inset: number): void => {
    const reach = SIGN_SIZE / 2 - inset;
    context.beginPath();
    if (good) {
      context.arc(0, 0, reach, 0, Math.PI * 2);
    } else {
      [[0, -reach], [reach, 0], [0, reach], [-reach, 0]].forEach(([x, y]) => { context.lineTo(x, y); });
      context.closePath();
    }
  };
  context.translate(SIGN_SIZE / 2, SIGN_SIZE / 2);
  context.lineJoin = 'round';
  context.lineCap = 'round';

  const paint = context.createLinearGradient(0, -SIGN_SIZE / 2, 0, SIGN_SIZE / 2);
  paint.addColorStop(0, good ? '#3f95ea' : '#ffb13d');
  paint.addColorStop(1, good ? '#1557a3' : '#ee7a12');
  outline(good ? 2 : 1);
  context.fillStyle = '#16141a';
  context.fill();
  outline(good ? 3 : 2.5);
  context.fillStyle = paint;
  context.fill();
  outline(good ? 4.5 : 5);
  context.strokeStyle = ink;
  context.lineWidth = 1.3;
  context.stroke();

  const { lines, solid } = ICONS[type];
  const scale = good ? 0.95 : 0.78;
  context.scale(scale, scale);
  context.lineWidth = 2.3;
  context.fillStyle = ink;
  if (lines !== undefined) {
    context.stroke(new Path2D(lines));
  }
  if (solid !== undefined) {
    context.fill(new Path2D(solid));
  }
  return canvas;
}

export function drawSigns (): Record<PowerupType, HTMLCanvasElement> {
  return Object.fromEntries(POWERUP_TYPES.map((type) => [type, drawSign(type)])) as Record<PowerupType, HTMLCanvasElement>;
}
