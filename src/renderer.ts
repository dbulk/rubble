import { BRICK_HEIGHT, BRICK_WIDTH, type Brick } from './bricks.ts';
import type { Blast, Debris, Dust } from './debris.ts';
import { BALL_SIZE, HEIGHT, NET_TOP, PADDLE_HEIGHT, PADDLE_TOP, WIDTH, type Game } from './game.ts';
import { POWERUPS } from './powerups.ts';
import { seeded } from './random.ts';
import type { Chunk } from './rubble.ts';
import { drawScenery } from './scenery.ts';
import { SIGN_SIZE, drawSigns } from './signs.ts';
import { DUST_SIZE, STONE, VARIANTS, drawSprites, makeCanvas } from './sprites.ts';

const STATUS_MIDDLE = 25; // in the empty rows above the bricks
const STATUS_MARGIN = 14;
const BALL_TURN = 24; // how far it moves up or down for each radian it turns

const ACTIVE_SIZE = 22; // the signs along the bottom for what's on
const MAX_SPARES = 5; // drawn one by one, before it turns to a number

/** What was caught, rising from where that was. Age runs from 0 to 1, when it's gone. */
export interface Callout { readonly text: string, readonly x: number, age: number }

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly scenery = makeCanvas(WIDTH, HEIGHT);
  readonly signs = drawSigns();
  private readonly sprites = drawSprites();
  private sceneryLevel = 0; // the level it was drawn for

  constructor () {
    ({ canvas: this.canvas, context: this.context } = makeCanvas(WIDTH, HEIGHT));
  }

  draw (game: Game, { chunks, dust, blasts }: Debris, name?: Callout, gain?: Callout): void {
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
    game.rubble.forEach((piece) => { this.drawChunk(piece); });
    blasts.forEach((blast) => { this.drawBlast(blast); });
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
      for (const { x, y } of game.inPlay) {
        const heavy = game.active.has('heavy');
        if (heavy) {
          this.drawGlow(x, y, BALL_SIZE * 1.5, 0.8);
        }
        const angle = (PADDLE_TOP - BALL_SIZE / 2 - y) / BALL_TURN;
        this.drawBall(x, y, angle, heavy);
        if (game.active.has('dynamite')) {
          this.drawFuse(x, y, angle);
        }
      }
    }
    if (gain !== undefined) {
      this.drawCallout(gain, 15, '#ffd76a', 10);
    }
    if (name !== undefined) {
      this.drawCallout(name, 18, '#fff', 30);
    }
  }

  /** Behind everything that moves. The money is a button over the top left corner. The balls are the spare ones, as the one in play is on the field. */
  private drawStatus ({ level, balls }: Game): void {
    const { context } = this;
    context.save();
    context.globalAlpha = 0.75;
    context.fillStyle = '#f1efe9';
    context.font = '600 22px system-ui, sans-serif';
    context.textBaseline = 'middle';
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

  private drawGlow (x: number, y: number, reach: number, strength: number): void {
    const { context } = this;
    const glow = context.createRadialGradient(x, y, 0, x, y, reach);
    glow.addColorStop(0, `rgb(255 225 140 / ${strength})`);
    glow.addColorStop(0.45, `rgb(255 130 40 / ${strength * 0.6})`);
    glow.addColorStop(1, 'rgb(255 80 20 / 0)');
    context.fillStyle = glow;
    context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }

  /** Sticks out of the ball and turns with it, with a spark at the end */
  private drawFuse (x: number, y: number, angle: number): void {
    const { context } = this;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.strokeStyle = '#e8412f';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, -BALL_SIZE / 2);
    context.lineTo(0, -BALL_SIZE / 2 - 5);
    context.stroke();
    this.drawGlow(0, -BALL_SIZE / 2 - 7, 8, 1);
    context.restore();
  }

  private drawBlast ({ x, y, age }: Blast): void {
    const { context } = this;
    const reach = BRICK_WIDTH * (0.6 + 1.2 * Math.sqrt(age));
    this.drawGlow(x, y, reach, 1 - age);
    context.save();
    context.globalAlpha = 1 - age;
    context.strokeStyle = '#ffe9b0';
    context.lineWidth = 5 * (1 - age);
    context.beginPath();
    context.arc(x, y, reach * 0.8, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  private drawCallout ({ text, x, age }: Callout, size: number, color: string, above: number): void {
    const { context } = this;
    context.save();
    context.globalAlpha = Math.min(1, 3 * (1 - age));
    context.font = `700 ${size}px system-ui, sans-serif`;
    context.textAlign = 'center';
    const reach = context.measureText(text).width / 2 + 6;
    const middle = Math.min(WIDTH - reach, Math.max(reach, x));
    const y = PADDLE_TOP - above - 24 * age;
    context.lineJoin = 'round';
    context.lineWidth = 4;
    context.strokeStyle = '#1d1a1f';
    context.strokeText(text, middle, y);
    context.fillStyle = color;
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

  private drawBall (x: number, y: number, angle = 0, heavy = false): void {
    const { context, sprites: { ball } } = this;
    const radius = BALL_SIZE / 2;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.drawImage(heavy ? ball.heavy : ball.surface, -radius, -radius, BALL_SIZE, BALL_SIZE);
    context.rotate(-angle);
    context.drawImage(ball.shading, -radius, -radius, BALL_SIZE, BALL_SIZE);
    context.restore();
  }
}
