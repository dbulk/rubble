import type { Chunk, Debris, Dust } from './debris.ts';
import {
  BALL_SIZE, BRICK_HEIGHT, BRICK_WIDTH, HEIGHT, PADDLE_HEIGHT, PADDLE_TOP, PADDLE_WIDTH, WIDTH, type Brick, type Game
} from './game.ts';
import { seeded } from './random.ts';
import { drawScenery } from './scenery.ts';
import { DUST_SIZE, STONE, VARIANTS, drawSprites, makeCanvas } from './sprites.ts';

const STATUS_MIDDLE = 25; // in the empty rows above the bricks
const STATUS_MARGIN = 14;
const BALL_TURN = 24; // how far it moves up or down for each radian it turns

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly scenery = makeCanvas(WIDTH, HEIGHT);
  private readonly sprites = drawSprites();
  private sceneryLevel = 0; // the level it was drawn for

  constructor () {
    ({ canvas: this.canvas, context: this.context } = makeCanvas(WIDTH, HEIGHT));
  }

  draw (game: Game, { chunks, dust }: Debris): void {
    const { context } = this;
    if (this.sceneryLevel !== game.level) {
      this.sceneryLevel = game.level;
      drawScenery(this.scenery.context, game.level);
    }
    context.drawImage(this.scenery.canvas, 0, 0, WIDTH, HEIGHT);
    this.drawStatus(game);
    game.bricks.forEach((brick) => { this.drawBrick(brick); });
    dust.forEach((puff) => { this.drawDust(puff); });
    chunks.forEach((chunk) => { this.drawChunk(chunk); });
    context.drawImage(this.sprites.paddle, game.paddle - PADDLE_WIDTH / 2, PADDLE_TOP, PADDLE_WIDTH, PADDLE_HEIGHT);
    if (!game.over) {
      // Turning with its height keeps it still while it sits on the paddle
      this.drawBall(game.ball.x, game.ball.y, (PADDLE_TOP - BALL_SIZE / 2 - game.ball.y) / BALL_TURN);
    }
  }

  /** Behind everything that moves. The balls are the spare ones, as the one in play is on the field. */
  private drawStatus ({ score, level, balls }: Game): void {
    const { context } = this;
    context.save();
    context.globalAlpha = 0.75;
    context.fillStyle = '#f1efe9';
    context.font = '600 22px system-ui, sans-serif';
    context.textBaseline = 'middle';
    context.fillText(String(score), STATUS_MARGIN, STATUS_MIDDLE);
    context.textAlign = 'center';
    context.fillText(`Level ${level}`, WIDTH / 2, STATUS_MIDDLE);
    for (let i = 0; i < balls - 1; i++) {
      this.drawBall(WIDTH - STATUS_MARGIN - BALL_SIZE / 2 - i * (BALL_SIZE + 8), STATUS_MIDDLE - 1);
    }
    context.restore();
  }

  private drawBrick ({ x, y, strength, left }: Brick): void {
    const variant = Math.floor(seeded(y * WIDTH + x)() * VARIANTS); // the same one every frame
    this.context.drawImage(this.sprites.bricks[strength][variant][strength - left], x, y, BRICK_WIDTH, BRICK_HEIGHT);
  }

  /** Spreads as it fades */
  private drawDust ({ x, y, size, age, strength }: Dust): void {
    const { context } = this;
    const scale = size * (0.6 + age) / DUST_SIZE;
    context.save();
    context.globalAlpha = 0.5 * (1 - age) ** 1.5;
    context.translate(x, y);
    context.scale(scale, scale);
    context.drawImage(this.sprites.dust[strength], -DUST_SIZE / 2, -DUST_SIZE / 2, DUST_SIZE, DUST_SIZE);
    context.restore();
  }

  /** Stone with a lit and a dark edge, which stay on the same sides as it tumbles */
  private drawChunk ({ x, y, angle, size, strength, corners }: Chunk): void {
    const { context } = this;
    const { light, dark } = STONE[strength];
    const edge = Math.min(1, size / 8);
    for (const { fill, offset } of [
      { fill: dark, offset: edge },
      { fill: light, offset: -edge },
      { fill: this.sprites.stone[strength], offset: 0 }
    ]) {
      context.save();
      context.translate(x + offset, y + offset);
      context.rotate(angle);
      context.beginPath();
      corners.forEach(([across, down]) => { context.lineTo(across * size, down * size); });
      context.fillStyle = fill;
      context.fill();
      context.restore();
    }
  }

  private drawBall (x: number, y: number, angle = 0): void {
    const { context, sprites: { ball } } = this;
    const radius = BALL_SIZE / 2;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.drawImage(ball.surface, -radius, -radius, BALL_SIZE, BALL_SIZE);
    context.rotate(-angle);
    context.drawImage(ball.shading, -radius, -radius, BALL_SIZE, BALL_SIZE);
    context.restore();
  }
}
