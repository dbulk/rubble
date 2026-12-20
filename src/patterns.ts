import type { Random } from './random.ts';

const ACROSS = 12;
const MIN_ROWS = 5;
const MAX_ROWS = 10;
const HARDEST = 5;

/** How likely there is to be a brick somewhere, and how hard it is. Only the order of the values matters. */
type Field = (x: number, y: number) => number;

// Each one is different every time, and mostly mirrored afterwards
const STYLES: ReadonlyArray<(random: Random) => Field> = [
  (random) => { // blobs
    const spots = Array.from({ length: 5 }, () => ({ x: random() * ACROSS, y: random() * MAX_ROWS, size: 1 + random() * 2 }));
    return (x, y) => Math.max(...spots.map((spot) => spot.size - Math.hypot(x - spot.x, y - spot.y)));
  },
  (random) => { // rings
    const [middle, gap] = [random() * 6, 1.1 + random()];
    return (x, y) => Math.cos(Math.hypot(x - ACROSS / 2 + 0.5, y - middle) * Math.PI / gap);
  },
  (random) => { // slanted stripes, which mirror into chevrons
    const [gap, slant] = [1.5 + random() * 1.5, random() < 0.5 ? 1 : -1];
    return (x, y) => Math.cos((x + slant * y) * Math.PI / gap);
  },
  (random) => { // waves
    const [phase, length, gap] = [random() * 6, 1 + random() * 1.5, 1.3 + random()];
    return (x, y) => Math.cos((y + Math.sin(x / length + phase)) * Math.PI / gap);
  },
  (random) => { // checks
    const [wide, tall] = [1 + Math.floor(random() * 3), 1 + Math.floor(random() * 2)];
    return (x, y) => (Math.floor(x / wide) + Math.floor(y / tall)) % 2;
  },
  (random) => { // weave
    const [across, down] = [1.5 + random() * 2, 1.5 + random() * 2];
    return (x, y) => Math.cos(x * Math.PI / across) * Math.cos(y * Math.PI / down);
  },
  (random) => () => random() // scattered
];

/** A random layout, 12 bricks across. Later ones have more rows and harder bricks. */
export function pattern (level: number, random: Random): string[] {
  const field = STYLES[Math.floor(random() * STYLES.length)](random);
  const mirrored = random() < 0.8;
  const rows = Math.min(MAX_ROWS, MIN_ROWS + Math.floor(level / 8) + Math.floor(random() * 3));
  const half = ACROSS / 2;
  const spots = Array.from({ length: rows * (mirrored ? half : ACROSS) }, (_, i) => {
    const x = i % (mirrored ? half : ACROSS);
    const y = Math.floor(i / (mirrored ? half : ACROSS));
    return { x, y, value: field(x, y) + random() * 0.3 }; // a little uneven, so no two are alike
  }).sort((a, b) => a.value - b.value);

  const cells = Array.from({ length: rows }, () => Array.from({ length: ACROSS }, () => ' '));
  const gaps = Math.floor(spots.length * (0.2 + random() * 0.25));
  const hardest = Math.min(HARDEST, 2 + Math.floor(level / 7));
  const rarity = Math.max(1.4, 2.5 - level / 40); // of hard bricks
  const filled = spots.slice(gaps);
  filled.forEach(({ x, y }, i) => {
    const strength = String(1 + Math.floor((i / filled.length) ** rarity * hardest));
    cells[y][x] = strength;
    if (mirrored) {
      cells[y][ACROSS - 1 - x] = strength;
    }
  });
  return cells.map((row) => row.join(''));
}
