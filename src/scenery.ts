import { HEIGHT, WIDTH } from './game.ts';
import SKYLINES from './skylines.ts';

/** The sky goes from the top down. The ridges shade from far to near, with mist at their feet. */
interface Light { sky: readonly string[], far: string, near: string, mist: string }

export const SCENES = SKYLINES.length;

const GROUND = 570; // just above the paddle
const STEPS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

// Dark enough everywhere for the ball to stand out
const LIGHTS: readonly Light[] = [
  { sky: ['#1b2740', '#4a4a6b', '#a8727c', '#c48a7a'], far: '#7d6680', near: '#1c1c2c', mist: '#95707f' }, // dawn
  { sky: ['#1a456c', '#33668c', '#5f8da7', '#86a5b0'], far: '#547688', near: '#16242e', mist: '#7f9aa4' }, // day
  { sky: ['#141a33', '#3b2f5c', '#8a4a6d', '#c9745a'], far: '#6d4468', near: '#151226', mist: '#9a5a68' }, // sunset
  { sky: ['#1f262d', '#38434c', '#59656c', '#78827f'], far: '#56626a', near: '#14191d', mist: '#7b878b' }, // storm
  { sky: ['#3a2233', '#6b363b', '#a65d3f', '#c68d52'], far: '#8a5546', near: '#22141a', mist: '#ad7656' }, // autumn
  { sky: ['#070b1a', '#101b38', '#233a5e', '#3d5a7d'], far: '#30486b', near: '#070b14', mist: '#4a6384' }, // moonlight
  { sky: ['#17393b', '#2c5853', '#5f8570', '#a3a27a'], far: '#4e7164', near: '#10201d', mist: '#869c80' }, // forest
  { sky: ['#243049', '#3f5170', '#76889f', '#9ca9b8'], far: '#65788f', near: '#1b2536', mist: '#95a4b5' } // frost
];

/** Heights above the ground, evenly spaced across the field */
export function heightsOf (skyline: string): number[] {
  let height = parseInt(skyline.slice(0, 2), 36);
  return [height, ...[...skyline.slice(2)].map((step) => (height += STEPS.indexOf(step) - 31))];
}

/** Everything behind the bricks, different on each level. It doesn't move, so it only needs drawing once a level. */
export function drawScenery (context: CanvasRenderingContext2D, level: number): void {
  const { sky, far, near, mist } = LIGHTS[(level - 1) % LIGHTS.length];
  const { name, ridges } = SKYLINES[(level - 1) % SCENES];
  const skylines = ridges.map(heightsOf);
  const air = context.createLinearGradient(0, 0, 0, GROUND - 100);
  sky.forEach((color, i) => { air.addColorStop(i / (sky.length - 1), color); });
  context.fillStyle = air;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  skylines.forEach((heights, i) => {
    const nearness = i / (skylines.length - 1);
    context.beginPath();
    context.moveTo(0, HEIGHT);
    heights.forEach((height, x) => { context.lineTo(x / (heights.length - 1) * WIDTH, GROUND - height); });
    context.lineTo(WIDTH, HEIGHT);
    context.fillStyle = far;
    context.fill();
    context.globalAlpha = nearness;
    context.fillStyle = near;
    context.fill();
    // Mist gathers at the foot of each ridge, less of it up close
    const haze = context.createLinearGradient(0, GROUND - Math.max(1, ...heights), 0, GROUND);
    haze.addColorStop(0, 'transparent');
    haze.addColorStop(1, mist);
    context.globalAlpha = 0.6 * (1 - nearness);
    context.fillStyle = haze;
    context.fill();
    context.globalAlpha = 1;
  });

  // Faint, and below the paddle, in the corner that the powerups don't use
  context.save();
  context.globalAlpha = 0.35;
  context.fillStyle = '#f1efe9';
  context.font = '12px system-ui, sans-serif';
  context.textAlign = 'right';
  context.fillText(name, WIDTH - 14, HEIGHT - 12);
  context.restore();
}
