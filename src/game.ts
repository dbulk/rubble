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
export const NET_TOP = HEIGHT - 6;

const PADDLE_SPEED = 620;
const START_SPEED = 460;
const HIT_SPEED_UP = 1.02; // per paddle hit
const MAX_SPEED = 800;
const MAX_BOUNCE = Math.PI / 3;
const SPREAD = Math.PI / 9; // between the balls that one splits into
const MAX_IN_PLAY = 15;
const MAX_LAUNCH = Math.PI / 8;
const TOP_ROWS = 2; // left empty above the bricks
const HIT_SCORE = 10;
const SLOW_PACE = 0.7;
const FAST_PACE = 1.25;
const FALL_SPEED = 150;
const DROP_REACH = 9; // from the middle of a falling powerup to where it can be caught

/** x and y are the top left corner. Strength is the hits it started with, and left is how many remain. */
export interface Brick { readonly x: number, readonly y: number, readonly strength: number, left: number }

/** A held ball sits on the paddle, this far from its middle, and already has the velocity it will leave with */
export interface Ball { x: number, y: number, vx: number, vy: number, held: boolean, offset: number }

/** A powerup on its way down. x and y are its middle. */
export interface Falling { readonly type: PowerupType, readonly x: number, y: number }

export type GameEvent =
  | { type: 'wall' | 'paddle' | 'lost' | 'cleared' | 'stick' | 'net' }
  | { type: 'crack' | 'break', brick: Brick }
  | { type: 'blast', x: number, y: number } // from its middle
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
  balls = BALLS; // to lose before the game is over. However many are in play, they count as one.
  paddle = WIDTH / 2;
  bricks = build(1);
  inPlay: Ball[] = [];
  falling: Falling[] = [];
  /** The powerups that are on, with the seconds or uses each has left */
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
    const reach = this.paddleWidth / 2;
    for (const ball of this.inPlay) {
      if (ball.held) {
        ball.x = clamp(this.paddle + clamp(ball.offset, -reach, reach), BALL_SIZE / 2, WIDTH - BALL_SIZE / 2);
      }
    }
  }

  /** Lets go of every ball on the paddle */
  launch (): void {
    this.inPlay.forEach((ball) => { ball.held = false; });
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
    if (this.inPlay.some(({ held }) => !held)) { // nothing runs out while every ball waits
      this.runDown(dt);
    }
    const pace = this.active.has('slow') ? SLOW_PACE : this.active.has('fast') ? FAST_PACE : 1;
    // One direction at a time, so it's clear which side of a brick was hit
    for (const ball of this.inPlay) {
      for (const axis of ['x', 'y'] as const) {
        // It may have been caught, or another may have cleared the level
        if (!ball.held && this.inPlay.includes(ball)) {
          this.move(ball, axis, dt * pace, events);
        }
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
    const { seconds, uses, opposite } = POWERUPS[type];
    const lasts = seconds ?? uses;
    if (type === 'extra') {
      this.balls++;
    } else if (type === 'multi') {
      this.split();
    } else if (opposite !== undefined && this.active.has(opposite)) {
      this.active.delete(opposite);
    } else if (lasts !== undefined) {
      this.active.set(type, lasts);
    }
  }

  /** Turns each ball into three, as far as there's room for them */
  private split (): void {
    for (const ball of [...this.inPlay]) {
      // Kept off the horizontal, where a ball takes forever to come back
      const angle = clamp(Math.atan2(ball.vx, Math.abs(ball.vy)), SPREAD - MAX_BOUNCE, MAX_BOUNCE - SPREAD);
      const speed = Math.hypot(ball.vx, ball.vy);
      const down = ball.vy > 0;
      for (const turn of [-SPREAD, SPREAD, 0]) {
        const target = turn === 0 ? ball : { ...ball };
        if (target !== ball) {
          if (this.inPlay.length >= MAX_IN_PLAY) {
            continue;
          }
          this.inPlay.push(target);
        }
        this.aim(target, speed, angle + turn);
        target.vy *= down ? -1 : 1;
      }
    }
  }

  /** Whether it was on, with a use left to take */
  private use (type: PowerupType): boolean {
    const left = this.active.get(type);
    if (left === undefined) {
      return false;
    }
    if (left > 1) {
      this.active.set(type, left - 1);
    } else {
      this.active.delete(type);
    }
    return true;
  }

  private runDown (dt: number): void {
    for (const [type, left] of this.active) {
      if (POWERUPS[type].seconds === undefined) {
        continue;
      }
      if (left > dt) {
        this.active.set(type, left - dt);
      } else {
        this.active.delete(type);
      }
    }
  }

  private move (ball: Ball, axis: 'x' | 'y', dt: number, events: GameEvent[]): void {
    const velocity = axis === 'x' ? 'vx' : 'vy';
    const from = ball[axis];
    ball[axis] += ball[velocity] * dt;

    const brick = this.touchedBrick(ball);
    if (brick !== undefined && this.active.has('heavy')) {
      this.smash(ball, events);
      if (!this.inPlay.includes(ball)) { // that cleared the level
        return;
      }
    } else if (brick !== undefined) {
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
      this.meetPaddle(ball, from, events);
    }
  }

  private touchedBrick ({ x, y }: Ball): Brick | undefined {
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

  /** Goes straight through everything it touches */
  private smash (ball: Ball, events: GameEvent[]): void {
    for (let brick = this.touchedBrick(ball); brick !== undefined; brick = this.touchedBrick(ball)) {
      this.hit(brick, events, brick.left);
      if (!this.inPlay.includes(ball)) {
        return;
      }
    }
  }

  private hit (brick: Brick, events: GameEvent[], force = 1): void {
    if (this.use('dynamite')) {
      this.blast(brick, events);
    } else {
      this.damage(brick, events, force);
    }
    if (this.bricks.length === 0) {
      events.push({ type: 'cleared' });
      this.level++;
      this.bricks = build(this.level);
      this.hold();
    }
  }

  /** Breaks a brick and all those around it, however strong */
  private blast ({ x, y }: Brick, events: GameEvent[]): void {
    events.push({ type: 'blast', x: x + BRICK_WIDTH / 2, y: y + BRICK_HEIGHT / 2 });
    this.bricks
      .filter((other) => Math.abs(other.x - x) <= BRICK_WIDTH && Math.abs(other.y - y) <= BRICK_HEIGHT)
      .forEach((other) => { this.damage(other, events, other.left); });
  }

  private damage (brick: Brick, events: GameEvent[], force: number): void {
    this.score += HIT_SCORE * force;
    brick.left -= force;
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
  }

  private meetPaddle (ball: Ball, fromY: number, events: GameEvent[]): void {
    const front = PADDLE_TOP - BALL_SIZE / 2;
    const offset = (ball.x - this.paddle) / ((this.paddleWidth + BALL_SIZE) / 2);
    if (fromY <= front && ball.y > front && Math.abs(offset) <= 1) {
      // Where the ball lands sets its angle: straight up off the middle, shallow off the ends
      ball.y = front;
      this.aim(ball, Math.min(MAX_SPEED, Math.hypot(ball.vx, ball.vy) * HIT_SPEED_UP), offset * MAX_BOUNCE);
      ball.held = this.use('magnet');
      ball.offset = ball.x - this.paddle;
      events.push({ type: ball.held ? 'stick' : 'paddle' });
    } else if (ball.vy > 0 && ball.y > NET_TOP - BALL_SIZE / 2 && this.use('net')) {
      ball.vy = -ball.vy;
      events.push({ type: 'net' });
    } else if (ball.y > HEIGHT + BALL_SIZE) {
      this.inPlay = this.inPlay.filter((other) => other !== ball);
      if (this.inPlay.length === 0) {
        this.balls--;
        this.falling = [];
        this.active.clear();
        this.hold();
        events.push({ type: 'lost' });
      }
    }
  }

  /** The angle is from straight up, and positive to the right */
  private aim (ball: Ball, speed: number, angle: number): void {
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
  }

  /** Starts over with one ball, on the paddle */
  private hold (): void {
    const ball = { x: this.paddle, y: PADDLE_TOP - BALL_SIZE / 2, vx: 0, vy: 0, held: true, offset: 0 };
    this.aim(ball, START_SPEED, (this.random() * 2 - 1) * MAX_LAUNCH);
    this.inPlay = [ball];
  }
}
