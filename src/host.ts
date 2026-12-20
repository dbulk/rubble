/**
 * Lets the page around the game's frame, if there is one, set the volume (0 to 1).
 * The game says it takes a volume, and a page that offers one answers now and on every change.
 */
export function onHostVolume (setVolume: (volume: number) => void): void {
  if (window.parent === window) {
    return;
  }
  window.addEventListener('message', ({ source, data }: MessageEvent) => {
    if (source === window.parent && data?.type === 'host:volume' && Number.isFinite(data.volume)) {
      setVolume(Math.min(1, Math.max(0, data.volume as number)));
    }
  });
  window.parent.postMessage({ type: 'game:uses', services: ['volume'] }, '*');
}
