import type { Chunk, Debris, Dust } from './debris.ts';
import {
  BALL_SIZE, BRICK_HEIGHT, BRICK_WIDTH, HEIGHT, NET_TOP, PADDLE_HEIGHT, PADDLE_TOP, WIDTH, type Brick, type Game
} from './game.ts';
import { POWERUPS } from './powerups.ts';
import { seeded } from './random.ts';
import { drawScenery } from './scenery.ts';
import { SIGN_SIZE, drawSigns } from './signs.ts';
import { DUST_SIZE, STONE, VARIANTS, drawSprites, makeCanvas } from './sprites.ts';

const STATUS_MIDDLE = 25; // in the empty rows above the bricks
const STATUS_MARGIN = 14;
const BALL_TURN = 24; // how far it moves up or down for each radian it turns

const ACTIVE_SIZE = 22; // the signs along the bottom for what's on
const MAX_SPARES = 5; // drawn one by one, before it turns to a number

/** The name of a powerup, rising from where it was caught. Age runs from 0 to 1, when it's gone. */
export interface Callout { readonly text: string, readonly x: number, age: number }

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly scenery = makeCanvas(WIDTH, HEIGHT);
  private readonly signs = drawSigns();
  private readonly sprites = drawSprites();
  private sceneryLevel = 0; // the level it was drawn for

  constructor () {
    ({ canvas: this.canvas, context: this.context } = makeCanvas(WIDTH, HEIGHT));
  }

  draw (game: Game, { chunks, dust }: Debris, callout?: Callout): void {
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
    this.drawActive(game);
    const { paddleWidth } = game;
    context.drawImage(this.sprites.paddles[paddleWidth], game.paddle - paddleWidth / 2, PADDLE_TOP, paddleWidth, PADDLE_HEIGHT);
    if (game.active.has('magnet')) {
      this.drawMagnet(game);
    }
    if (game.active.has('net')) {
      this.drawNet();
    }
    game.falling.forEach(({ type, x, y }) => { this.drawSign(this.signs[type], x, y, SIGN_SIZE); });
    if (!game.over) {
      // Turning with its height keeps a ball still while it sits on the paddle
      game.inPlay.forEach(({ x, y }) => { this.drawBall(x, y, (PADDLE_TOP - BALL_SIZE / 2 - y) / BALL_TURN); });
    }
    if (callout !== undefined) {
      this.drawCallout(callout);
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
    const spares = balls - 1;
    if (spares > MAX_SPARES) {
      context.textAlign = 'right';
      context.fillText(`× ${spares}`, WIDTH - STATUS_MARGIN, STATUS_MIDDLE);
      this.drawBall(WIDTH - STATUS_MARGIN - context.measureText(`× ${spares}`).width - BALL_SIZE, STATUS_MIDDLE - 1);
    }
    for (let i = 0; i < spares && spares <= MAX_SPARES; i++) {
      this.drawBall(WIDTH - STATUS_MARGIN - BALL_SIZE / 2 - i * (BALL_SIZE + 8), STATUS_MIDDLE - 1);
    }
    context.restore();
  }

  private drawSign (sign: HTMLCanvasElement, x: number, y: number, size: number): void {
    this.context.drawImage(sign, x - size / 2, y - size / 2, size, size);
  }

  /** Under the paddle, each with a bar that shrinks as it runs out */
  private drawActive ({ active }: Game): void {
    const { context } = this;
    let x = STATUS_MARGIN + ACTIVE_SIZE / 2;
    for (const [type, left] of active) {
      const { seconds, uses } = POWERUPS[type];
      this.drawSign(this.signs[type], x, HEIGHT - 24, ACTIVE_SIZE);
      context.fillStyle = 'rgb(0 0 0 / 0.5)';
      context.fillRect(x - ACTIVE_SIZE / 2, HEIGHT - 11, ACTIVE_SIZE, 3);
      context.fillStyle = '#f1efe9';
      context.fillRect(x - ACTIVE_SIZE / 2, HEIGHT - 11, ACTIVE_SIZE * left / (seconds ?? uses ?? left), 3);
      x += ACTIVE_SIZE + 8;
    }
  }

  /** A glow along the top of the paddle */
  private drawMagnet ({ paddle, paddleWidth }: Game): void {
    const { context } = this;
    context.save();
    context.shadowColor = '#4bd0ff';
    context.shadowBlur = 12;
    context.fillStyle = '#b5efff';
    context.fillRect(paddle - paddleWidth / 2, PADDLE_TOP - 1, paddleWidth, 2.5);
    context.restore();
  }

  /** Two ropes with a zigzag between them, across the bottom */
  private drawNet (): void {
    const { context } = this;
    const depth = HEIGHT - NET_TOP;
    context.save();
    context.strokeStyle = '#ffe27a';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 0, i = 0; x <= WIDTH; x += depth, i++) {
      context.lineTo(x, i % 2 === 0 ? NET_TOP : HEIGHT);
    }
    context.stroke();
    context.lineWidth = 2;
    context.strokeRect(-2, NET_TOP, WIDTH + 4, depth - 1);
    context.restore();
  }

  private drawCallout ({ text, x, age }: Callout): void {
    const { context } = this;
    context.save();
    context.globalAlpha = Math.min(1, 3 * (1 - age));
    context.font = '700 18px system-ui, sans-serif';
    context.textAlign = 'center';
    const reach = context.measureText(text).width / 2 + 6;
    const middle = Math.min(WIDTH - reach, Math.max(reach, x));
    const y = PADDLE_TOP - 28 - 24 * age;
    context.lineJoin = 'round';
    context.lineWidth = 4;
    context.strokeStyle = '#1d1a1f';
    context.strokeText(text, middle, y);
    context.fillStyle = '#fff';
    context.fillText(text, middle, y);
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
