import { LEVELS } from './levels.ts';
import { Drops, POWERUPS, type PowerupType } from './powerups.ts';
import type { Random } from './random.ts';

export const WIDTH = 600;
export const HEIGHT = 640;
export const BALL_SIZE = 14;
export const PADDLE_WIDTH = 96;
export const LONG_PADDLE_WIDTH = 144;
export const SHORT_PADDLE_WIDTH = 64;
export const PADDLE_HEIGHT = 14;
export const PADDLE_TOP = HEIGHT - 44;
export const BRICK_WIDTH = 50;
export const BRICK_HEIGHT = 24;
export const BALLS = 3;

const PADDLE_SPEED = 620;
const START_SPEED = 460;
const HIT_SPEED_UP = 1.02; // per paddle hit
const MAX_SPEED = 800;
const MAX_BOUNCE = Math.PI / 3;
const MAX_LAUNCH = Math.PI / 8;
const TOP_ROWS = 2; // left empty above the bricks
const HIT_SCORE = 10;
const SLOW_PACE = 0.7;
const FAST_PACE = 1.25;
const FALL_SPEED = 150;
const DROP_REACH = 9; // from the middle of a falling powerup to where it can be caught

/** x and y are the top left corner. Strength is the hits it started with, and left is how many remain. */
export interface Brick { readonly x: number, readonly y: number, readonly strength: number, left: number }

/** A powerup on its way down. x and y are its middle. */
export interface Falling { readonly type: PowerupType, readonly x: number, y: number }

export type GameEvent =
  | { type: 'wall' | 'paddle' | 'lost' | 'cleared' }
  | { type: 'crack' | 'break', brick: Brick }
  | { type: 'good' | 'bad', powerup: PowerupType };

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

function build (level: number): Brick[] {
  return LEVELS[(level - 1) % LEVELS.length].flatMap((row, y) => [...row].flatMap((cell, x) => {
    const strength = Number(cell);
    return strength === 0
      ? []
      : [{ x: x * BRICK_WIDTH, y: (y + TOP_ROWS) * BRICK_HEIGHT, strength, left: strength }];
  }));
}

/** The rules and physics. Ball and paddle positions are centers, in field units; time is in seconds. */
export class Game {
  score = 0;
  level = 1;
  balls = BALLS; // including the one in play
  paddle = WIDTH / 2;
  held = true; // the ball sits on the paddle until launch()
  bricks = build(1);
  readonly ball = { x: 0, y: 0, vx: 0, vy: 0 };
  falling: Falling[] = [];
  /** The powerups that are on, with the seconds each has left */
  readonly active = new Map<PowerupType, number>();
  private readonly drops: Drops;
  private readonly random: Random;

  constructor (random: Random) {
    this.random = random;
    this.drops = new Drops(random);
    this.hold();
  }

  get over (): boolean {
    return this.balls === 0;
  }

  get paddleWidth (): number {
    return this.active.has('long') ? LONG_PADDLE_WIDTH : this.active.has('short') ? SHORT_PADDLE_WIDTH : PADDLE_WIDTH;
  }

  placePaddle (x: number): void {
    this.paddle = clamp(x, this.paddleWidth / 2, WIDTH - this.paddleWidth / 2);
    if (this.held) {
      this.ball.x = this.paddle;
    }
  }

  launch (): void {
    if (this.held && !this.over) {
      this.held = false;
      this.aim(START_SPEED, (this.random() * 2 - 1) * MAX_LAUNCH);
    }
  }

  /**
   * Moves everything on by dt, which has to be short enough that the ball can't cross a brick in one step.
   * The control runs from -1 (full speed left) to 1 (full speed right).
   */
  step (dt: number, control: number): GameEvent[] {
    if (this.over) {
      return [];
    }
    this.placePaddle(this.paddle + clamp(control, -1, 1) * PADDLE_SPEED * dt);
    const events: GameEvent[] = [];
    this.moveFalling(dt, events);
    if (!this.held) { // nothing runs out while the ball waits
      this.runDown(dt);
    }
    const pace = this.active.has('slow') ? SLOW_PACE : this.active.has('fast') ? FAST_PACE : 1;
    // One direction at a time, so it's clear which side of a brick was hit
    for (const axis of ['x', 'y'] as const) {
      if (!this.held) {
        this.move(axis, dt * pace, events);
      }
    }
    return events;
  }

  private moveFalling (dt: number, events: GameEvent[]): void {
    for (const drop of this.falling) {
      drop.y += FALL_SPEED * dt;
    }
    const isCaught = ({ x, y }: Falling): boolean =>
      Math.abs(x - this.paddle) < this.paddleWidth / 2 + DROP_REACH &&
      y > PADDLE_TOP - DROP_REACH && y < PADDLE_TOP + PADDLE_HEIGHT + DROP_REACH;
    const caught = this.falling.filter(isCaught);
    this.falling = this.falling.filter((drop) => !caught.includes(drop) && drop.y < HEIGHT + 20);
    for (const { type } of caught) {
      this.take(type);
      events.push({ type: POWERUPS[type].good ? 'good' : 'bad', powerup: type });
    }
  }

  private take (type: PowerupType): void {
    const { seconds, opposite } = POWERUPS[type];
    if (type === 'extra') {
      this.balls++;
    } else if (opposite !== undefined && this.active.has(opposite)) {
      this.active.delete(opposite);
    } else if (seconds !== undefined) {
      this.active.set(type, seconds);
    }
  }

  private runDown (dt: number): void {
    for (const [type, left] of this.active) {
      if (left > dt) {
        this.active.set(type, left - dt);
      } else {
        this.active.delete(type);
      }
    }
  }

  private move (axis: 'x' | 'y', dt: number, events: GameEvent[]): void {
    const { ball } = this;
    const velocity = axis === 'x' ? 'vx' : 'vy';
    const from = ball[axis];
    ball[axis] += ball[velocity] * dt;

    const brick = this.touchedBrick();
    if (brick !== undefined) {
      ball[axis] = from;
      ball[velocity] = -ball[velocity];
      this.hit(brick, events);
      return;
    }
    const far = axis === 'x' ? WIDTH - BALL_SIZE / 2 : Infinity; // no floor
    const inside = clamp(ball[axis], BALL_SIZE / 2, far);
    if (inside !== ball[axis]) {
      ball[axis] = inside;
      ball[velocity] = -ball[velocity];
      events.push({ type: 'wall' });
    }
    if (axis === 'y') {
      this.meetPaddle(from, events);
    }
  }

  private touchedBrick (): Brick | undefined {
    const { x, y } = this.ball;
    const reachX = (BRICK_WIDTH + BALL_SIZE) / 2;
    const reachY = (BRICK_HEIGHT + BALL_SIZE) / 2;
    let touched: Brick | undefined;
    let nearest = Infinity;
    for (const brick of this.bricks) {
      const dx = Math.abs(brick.x + BRICK_WIDTH / 2 - x);
      const dy = Math.abs(brick.y + BRICK_HEIGHT / 2 - y);
      if (dx < reachX && dy < reachY && dx + dy < nearest) {
        touched = brick;
        nearest = dx + dy;
      }
    }
    return touched;
  }

  private hit (brick: Brick, events: GameEvent[]): void {
    this.score += HIT_SCORE;
    brick.left--;
    if (brick.left > 0) {
      events.push({ type: 'crack', brick });
      return;
    }
    events.push({ type: 'break', brick });
    this.bricks = this.bricks.filter((other) => other !== brick);
    const drop = this.drops.next(this.level);
    if (drop !== undefined) {
      this.falling.push({ type: drop, x: brick.x + BRICK_WIDTH / 2, y: brick.y + BRICK_HEIGHT / 2 });
    }
    if (this.bricks.length === 0) {
      events.push({ type: 'cleared' });
      this.level++;
      this.bricks = build(this.level);
      this.hold();
    }
  }

  private meetPaddle (fromY: number, events: GameEvent[]): void {
    const { ball } = this;
    const front = PADDLE_TOP - BALL_SIZE / 2;
    const offset = (ball.x - this.paddle) / ((this.paddleWidth + BALL_SIZE) / 2);
    if (fromY <= front && ball.y > front && Math.abs(offset) <= 1) {
      // Where the ball lands sets its angle: straight up off the middle, shallow off the ends
      ball.y = front;
      this.aim(Math.min(MAX_SPEED, Math.hypot(ball.vx, ball.vy) * HIT_SPEED_UP), offset * MAX_BOUNCE);
      events.push({ type: 'paddle' });
    } else if (ball.y > HEIGHT + BALL_SIZE) {
      this.balls--;
      this.falling = [];
      this.active.clear();
      this.hold();
      events.push({ type: 'lost' });
    }
  }

  /** The angle is from straight up, and positive to the right */
  private aim (speed: number, angle: number): void {
    this.ball.vx = Math.sin(angle) * speed;
    this.ball.vy = -Math.cos(angle) * speed;
  }

  private hold (): void {
    this.held = true;
    Object.assign(this.ball, { x: this.paddle, y: PADDLE_TOP - BALL_SIZE / 2, vx: 0, vy: 0 });
  }
}
