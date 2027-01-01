import { BRICK_HEIGHT, BRICK_WIDTH, build, type Brick } from './bricks.ts';
import { BAD_TYPES, POWERUPS, type PowerupType } from './powerups.ts';
import { seeded, shuffle, type Random } from './random.ts';
import { crumble, fall, type Rubble } from './rubble.ts';
import { Shop, type Ware } from './shop.ts';

export const WIDTH = 600;
export const HEIGHT = 640;
export const BALL_SIZE = 14;
export const PADDLE_WIDTH = 96;
export const LONG_PADDLE_WIDTH = 144;
export const SHORT_PADDLE_WIDTH = 64;
export const PADDLE_HEIGHT = 14;
export const PADDLE_TOP = HEIGHT - 44;
export const BALLS = 3;
export const NET_TOP = HEIGHT - 6;

const PADDLE_SPEED = 620;
const START_SPEED = 460;
const HIT_SPEED_UP = 1.02; // per paddle hit
const MAX_SPEED = 800;
// After the first levels, both go up with each good powerup bought, or those would make the later levels easier
const LAST_EASY_LEVEL = 5;
const HIT_SPEED_UP_PER_POWERUP = 0.001;
const MAX_SPEED_PER_POWERUP = 20;
const MAX_BOUNCE = Math.PI / 3;
const SPREAD = Math.PI / 9; // between the balls that one splits into
const MAX_IN_PLAY = 15;
const MAX_LAUNCH = Math.PI / 8;
const SLOW_PACE = 0.7;
const FAST_PACE = 1.25;
const FALL_SPEED = 150;
const DROP_REACH = 9; // from the middle of a falling powerup to where it can be caught

/** A held ball sits on the paddle, this far from its middle, and already has the velocity it will leave with */
export interface Ball { x: number, y: number, vx: number, vy: number, held: boolean, offset: number }

/** A powerup on its way down. x and y are its middle. */
export interface Falling { readonly type: PowerupType, readonly x: number, y: number }

/** All that a player can do. The same seed, steps and input always give the same game. */
export interface Input {
  /** From -1 (full speed left) to 1 (full speed right) */
  readonly control?: number
  /** Where to put the paddle, for a mouse or a finger */
  readonly paddle?: number
  /** Lets go of every ball on the paddle, if there's anything to hit */
  readonly launch?: boolean
  /** Hides it in the bricks that are left, so it counts from now on, if there's the money for it */
  readonly buy?: Ware
}

export type GameEvent =
  | { type: 'wall' | 'paddle' | 'lost' | 'stick' | 'net' }
  | { type: 'cleared' } // the last brick broke, and its rubble is still falling
  | { type: 'level' } // that has landed, and the next level is up
  | { type: 'catch', value: number }
  | { type: 'buy' }
  | { type: 'crack' | 'break', brick: Brick }
  | { type: 'blast', x: number, y: number } // from its middle
  | { type: 'good' | 'bad', powerup: PowerupType };

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/** The rules and physics. Ball and paddle positions are centers, in field units; time is in seconds. */
export class Game {
  level = 1;
  balls = BALLS; // to lose before the game is over. However many are in play, they count as one.
  paddle = WIDTH / 2;
  bricks: Brick[];
  inPlay: Ball[] = [];
  falling: Falling[] = [];
  rubble: Rubble[] = [];
  readonly shop = new Shop();
  /** The powerups that are on, with the seconds or uses each has left, or Infinity for the whole level */
  readonly active = new Map<PowerupType, number>();
  readonly seed: number;
  private readonly random: Random;

  constructor (seed: number) {
    this.seed = seed;
    this.random = seeded(seed);
    this.bricks = build(1, this.random);
    this.hold();
  }

  get over (): boolean {
    return this.balls === 0;
  }

  get paddleWidth (): number {
    return this.active.has('long') ? LONG_PADDLE_WIDTH : this.active.has('short') ? SHORT_PADDLE_WIDTH : PADDLE_WIDTH;
  }

  private placePaddle (x: number): void {
    this.paddle = clamp(x, this.paddleWidth / 2, WIDTH - this.paddleWidth / 2);
    const reach = this.paddleWidth / 2;
    for (const ball of this.inPlay) {
      if (ball.held) {
        ball.x = clamp(this.paddle + clamp(ball.offset, -reach, reach), BALL_SIZE / 2, WIDTH - BALL_SIZE / 2);
      }
    }
  }

  private launch (): void {
    if (this.bricks.length > 0) {
      this.inPlay.forEach((ball) => { ball.held = false; });
    }
  }

  /** Returns whether there was the money for it */
  private buy (ware: Ware): boolean {
    const badBefore = this.shop.bad(this.level);
    if (!this.shop.buy(ware, this.level)) {
      return false;
    }
    if (ware === 'sorting') {
      const brick = this.bricks.find(({ hides }) => hides !== undefined && !POWERUPS[hides].good);
      if (brick !== undefined) {
        brick.hides = undefined;
      }
    } else {
      this.hide([ware, ...this.pickBad(this.shop.bad(this.level) - badBefore)]);
    }
    return true;
  }

  /**
   * Moves everything on by dt, which has to be short enough that the ball can't cross a brick in one step.
   * With no time at all it only takes the input, for what's bought while the game is paused.
   */
  step (dt: number, { control = 0, paddle, launch, buy }: Input = {}): GameEvent[] {
    if (this.over) {
      return [];
    }
    const events: GameEvent[] = [];
    if (paddle !== undefined) {
      this.placePaddle(paddle);
    }
    if (launch === true) {
      this.launch();
    }
    if (buy !== undefined && this.buy(buy)) {
      events.push({ type: 'buy' });
    }
    if (dt === 0) {
      return events;
    }
    this.placePaddle(this.paddle + clamp(control, -1, 1) * PADDLE_SPEED * dt);
    this.moveFalling(dt, events);
    this.moveRubble(dt, events);
    if (this.bricks.length === 0 && this.rubble.length === 0) {
      this.startLevel(this.level + 1);
      events.push({ type: 'level' });
    }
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

  private moveRubble (dt: number, events: GameEvent[]): void {
    let value = 0;
    this.rubble = this.rubble.filter((piece) => {
      fall(piece, dt);
      const reach = piece.size / 2;
      const inside = clamp(piece.x, reach, WIDTH - reach);
      if (inside !== piece.x) { // off the side walls, so it can always be caught
        piece.x = inside;
        piece.vx = -piece.vx;
      }
      if (Math.abs(piece.x - this.paddle) < this.paddleWidth / 2 + reach &&
        piece.y > PADDLE_TOP - reach && piece.y < PADDLE_TOP + PADDLE_HEIGHT + reach) {
        value += piece.value;
        return false;
      }
      return piece.y < HEIGHT + piece.size;
    });
    if (value > 0) {
      this.shop.earn(value);
      events.push({ type: 'catch', value });
    }
  }

  private startLevel (level: number): void {
    this.level = level;
    this.balls = Math.max(this.balls, BALLS); // extra ones are kept
    this.active.clear();
    this.bricks = build(level, this.random);
    this.hide([...this.shop.good, ...this.pickBad(this.shop.bad(level))]);
  }

  private pickBad (count: number): PowerupType[] {
    return Array.from({ length: count }, () => BAD_TYPES[Math.floor(this.random() * BAD_TYPES.length)]);
  }

  /** One to a brick, as far as there are bricks for them */
  private hide (types: readonly PowerupType[]): void {
    const free = shuffle(this.bricks.filter(({ hides }) => hides === undefined), this.random);
    types.slice(0, free.length).forEach((type, i) => { free[i].hides = type; });
  }

  private take (type: PowerupType): void {
    const { seconds, uses, wholeLevel, opposite } = POWERUPS[type];
    const lasts = wholeLevel === true ? Infinity : seconds ?? uses;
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
    brick.left -= force;
    if (brick.left > 0) {
      events.push({ type: 'crack', brick });
      return;
    }
    events.push({ type: 'break', brick });
    this.bricks = this.bricks.filter((other) => other !== brick);
    this.rubble.push(...crumble(brick, this.random));
    if (brick.hides !== undefined) {
      this.falling.push({ type: brick.hides, x: brick.x + BRICK_WIDTH / 2, y: brick.y + BRICK_HEIGHT / 2 });
    }
  }

  private meetPaddle (ball: Ball, fromY: number, events: GameEvent[]): void {
    const front = PADDLE_TOP - BALL_SIZE / 2;
    const offset = (ball.x - this.paddle) / ((this.paddleWidth + BALL_SIZE) / 2);
    if (fromY <= front && ball.y > front && Math.abs(offset) <= 1) {
      // Where the ball lands sets its angle: straight up off the middle, shallow off the ends
      ball.y = front;
      this.aim(ball, this.speedUp(Math.hypot(ball.vx, ball.vy)), offset * MAX_BOUNCE);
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

  /** How fast a ball leaves the paddle, from how fast it came */
  private speedUp (speed: number): number {
    const bought = this.level > LAST_EASY_LEVEL ? this.shop.good.length : 0;
    return Math.min(MAX_SPEED + bought * MAX_SPEED_PER_POWERUP, speed * (HIT_SPEED_UP + bought * HIT_SPEED_UP_PER_POWERUP));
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
