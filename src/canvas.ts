const { width, height } = window.screen;
/** Canvas pixels per field unit: 2, or 3 where a field of 600 by 640 filling the screen would need more to stay sharp */
export const RESOLUTION = Math.min(width / 600, height / 640) * window.devicePixelRatio > 2.1 ? 3 : 2;

export function makeCanvas (width: number, height: number): { canvas: HTMLCanvasElement, context: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = width * RESOLUTION;
  canvas.height = height * RESOLUTION;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('This browser has no 2D canvas');
  }
  context.scale(RESOLUTION, RESOLUTION);
  return { canvas, context };
}
