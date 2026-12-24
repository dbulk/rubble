import { Scene } from '@dbulk/game-shell';
import { Effects } from './effects.ts';
import { Game, HEIGHT, WIDTH } from './game.ts';
import { seeded } from './random.ts';
import { Renderer } from './renderer.ts';

const SEED = 5;
const STILL = 7; // seconds in, with some bricks broken
const STEP = 1 / 240;
const STATUS = 48; // the height at the top with the level and the balls left, which stays out of view
const SWAY = 26; // how far from its middle the paddle meets the ball, so that it doesn't go straight up and down

/** A game that plays itself behind the start screen */
export function makeDemo (): Scene {
  const renderer = new Renderer();
  const effects = new Effects(seeded(SEED));
  let game = new Game(SEED);
  let played = 0;

  const step = (): void => {
    // Towards whichever ball gets there first
    const [next] = [...game.inPlay].sort((a, b) => (b.vy > 0 ? b.y : -1) - (a.vy > 0 ? a.y : -1));
    const paddle = next === undefined ? undefined : next.x + Math.sin(played * 1.7) * SWAY;
    for (const event of game.step(STEP, { paddle, launch: true })) {
      effects.react(event, game, false);
    }
    effects.step(STEP);
    if (game.over) {
      game = new Game(SEED);
    }
  };

  return new Scene(STILL, (context, width, height, time) => {
    for (; played < time; played += STEP) {
      step();
    }
    renderer.draw(game, effects);
    // Covers the box, with the bottom in view, as that's where the rubble goes
    const { canvas } = renderer;
    const scale = Math.max(width / WIDTH, height / (HEIGHT - STATUS));
    const [across, down] = [WIDTH * scale, HEIGHT * scale];
    const top = Math.max(height - down, -STATUS * scale);
    context.drawImage(canvas, (width - across) / 2, top, across, down);
    context.fillStyle = 'rgb(16 14 24 / .5)'; // so the text stands out
    context.fillRect(0, 0, width, height);
  });
}
