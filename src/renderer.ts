import type { Chunk } from './debris.ts';
import {
  BALL_SIZE, BRICK_HEIGHT, BRICK_WIDTH, HEIGHT, PADDLE_HEIGHT, PADDLE_TOP, PADDLE_WIDTH, WIDTH, type Brick, type Game
} from './game.ts';
import { drawScenery } from './scenery.ts';

const RESOLUTION = 2; // canvas pixels per field unit, to stay sharp on dense screens

const STATUS_MIDDLE = 25; // in the empty rows above the bricks
const STATUS_MARGIN = 14;

// By strength: sandstone, slate, granite
const STONE: Record<number, { face: string, light: string, dark: string }> = {
  1: { face: '#c9a26b', light: '#e2c28f', dark: '#94713f' },
  2: { face: '#7d8fa3', light: '#a3b3c4', dark: '#56667a' },
  3: { face: '#57505f', light: '#7b7285', dark: '#37323d' }
};

// Across a brick from 0 to 1. The first hit shows the first crack, and so on.
const CRACKS = [
  [[0.3, 0], [0.38, 0.35], [0.28, 0.6], [0.42, 1]],
  [[1, 0.3], [0.8, 0.45], [0.66, 0.35], [0.38, 0.5]]
];

function makeCanvas (): { canvas: HTMLCanvasElement, context: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * RESOLUTION;
  canvas.height = HEIGHT * RESOLUTION;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('This browser has no 2D canvas');
  }
  context.scale(RESOLUTION, RESOLUTION);
  return { canvas, context };
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly scenery = makeCanvas();
  private sceneryLevel = 0; // the level it was drawn for

  constructor () {
    ({ canvas: this.canvas, context: this.context } = makeCanvas());
  }

  draw (game: Game, chunks: readonly Chunk[]): void {
    const { context } = this;
    if (this.sceneryLevel !== game.level) {
      this.sceneryLevel = game.level;
      drawScenery(this.scenery.context, game.level);
    }
    context.drawImage(this.scenery.canvas, 0, 0, WIDTH, HEIGHT);
    this.drawStatus(game);
    game.bricks.forEach((brick) => { this.drawBrick(brick); });
    chunks.forEach((chunk) => { this.drawChunk(chunk); });
    this.drawPaddle(game.paddle - PADDLE_WIDTH / 2);
    if (!game.over) {
      this.drawBall(game.ball.x, game.ball.y);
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
    const { context } = this;
    const { face, light, dark } = STONE[strength];
    const width = BRICK_WIDTH - 2;
    const height = BRICK_HEIGHT - 2;
    context.save();
    context.translate(x + 1, y + 1);
    context.fillStyle = dark;
    context.fillRect(0, 0, width, height);
    context.fillStyle = light;
    context.fillRect(0, 0, width - 2, height - 3);
    context.fillStyle = face;
    context.fillRect(2, 2, width - 4, height - 5);
    context.strokeStyle = '#15121a';
    context.lineWidth = 2;
    for (const crack of CRACKS.slice(0, strength - left)) {
      context.beginPath();
      crack.forEach(([across, down]) => { context.lineTo(across * width, down * height); });
      context.stroke();
    }
    context.restore();
  }

  private drawChunk ({ x, y, angle, size, strength }: Chunk): void {
    const { context } = this;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = STONE[strength].face;
    context.fillRect(-size / 2, -size / 3, size, size * 2 / 3);
    context.restore();
  }

  /** A steel beam */
  private drawPaddle (x: number): void {
    const { context } = this;
    context.fillStyle = '#e0762f';
    context.fillRect(x, PADDLE_TOP, PADDLE_WIDTH, PADDLE_HEIGHT);
    context.fillStyle = '#a84f18';
    context.fillRect(x, PADDLE_TOP + 4, PADDLE_WIDTH, PADDLE_HEIGHT - 8);
  }

  /** A wrecking ball */
  private drawBall (x: number, y: number): void {
    const { context } = this;
    const radius = BALL_SIZE / 2;
    context.fillStyle = '#f1efe9';
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#a9a9b4';
    context.beginPath();
    context.arc(x + 1.5, y + 1.5, radius - 2.5, 0, Math.PI * 2);
    context.fill();
  }
}
