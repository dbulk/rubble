export default `
:host {
  --fg: #1b1b1b;
  --bg: #fff;
  --line: #d0d3d6;
  --key: #dfe2e5;
  --accent: #2f6fbd;
  /* Fills the box it's given, and measures itself by it */
  display: block;
  position: relative;
  height: 100%;
  min-height: 240px;
  overflow: auto;
  container-type: size;
  background: var(--bg);
  color: var(--fg);
  font-family: system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :host {
    --fg: #f2f2f2;
    --bg: #17181a;
    --line: #3d4043;
    --key: #45494d;
  }
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }

/* As wide as its height leaves room for */
.page { width: min(100%, max(200px, (100cqh - 72px) * 15 / 16)); margin: 0 auto; padding: 10px; }
header { display: flex; align-items: center; gap: 8px; }
h1 { flex: 1; margin: 0; font-size: 22px; }

button {
  min-height: 38px;
  padding: 0 14px;
  border: 0;
  border-radius: 6px;
  background: var(--key);
  color: var(--fg);
  font: 600 15px system-ui, sans-serif;
  cursor: pointer;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}
button:disabled, button[aria-disabled=true] { opacity: .45; cursor: default; }
button:focus-visible { outline: 3px solid #4b8fe2; outline-offset: 2px; }
@media (hover: hover) { button:not(:disabled, [aria-disabled=true]):hover { filter: brightness(.93); } }
.primary { background: var(--accent); color: #fff; }

/* While the game holds the mouse, nothing can be clicked, so this takes the place of the buttons */
.held { display: none; margin: 0; min-height: 38px; align-content: center; font-size: 14px; text-align: right; }
.holding .held { display: block; }
.holding header button { display: none; }
kbd { padding: 1px 6px; border: 1px solid currentcolor; border-radius: 4px; font: 600 12px system-ui, sans-serif; }

/* Over the game only, dimming it, as the page around it stays in use */
dialog {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: min(320px, calc(100% - 32px));
  height: fit-content;
  max-height: calc(100% - 20px);
  margin: auto;
  overflow: auto;
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg);
  color: var(--fg);
  text-align: center;
}
h2 { margin: 4px 0 8px; font-size: 20px; }
dialog p { margin: 0 0 18px; line-height: 1.5; white-space: pre-line; }
/* No panel but the game's own dimmed screen, unless there's something to read closely or type into */
dialog:not(:has(form, .shop)) {
  --fg: #fff;
  --key: rgb(255 255 255 / .2);
  border: 0;
  border-radius: 0;
  background: rgb(0 0 0 / .7);
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .7);
}
dialog:not(:has(form, .shop)) h2 { font-size: 30px; }

/* The count before play carries on. See-through, so it can't hide the ball. */
.count {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  color: rgb(255 255 255 / .15);
  font: 400 min(36cqw, 36cqh) system-ui, sans-serif;
  -webkit-text-stroke: 3px #fff;
  opacity: .6;
  filter: drop-shadow(0 0 3px rgb(0 0 0 / .7));
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
}

/* The start screen. Every measure is of the box, so Play is in the same place in every game. */
.start {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
}
.start canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.main { position: absolute; inset: 0; }
.main[inert] { visibility: hidden; } /* under a page that's open */
.top {
  position: absolute;
  inset: 0 12px auto;
  height: 50cqh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2.5cqh;
}
.start h1 { flex: none; font-size: min(12cqw, 14cqh); line-height: 1; }
.start h1 svg { display: block; fill: currentColor; }
.top p { margin: 0; font-size: clamp(13px, 2.6cqh, 17px); opacity: .85; }
.play {
  --height: clamp(46px, 10cqh, 60px);
  position: absolute;
  top: 53cqh;
  left: calc(50% - 100px);
  width: 200px;
  height: var(--height);
  background: var(--go, var(--accent));
  color: var(--on-go, #fff);
  font-size: clamp(20px, 4cqh, 26px);
}
/* From Play down to the links */
.under {
  position: absolute;
  inset: calc(53cqh + clamp(46px, 10cqh, 60px)) 8px calc(2.5cqh + 48px);
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  justify-content: center;
  gap: 6px;
  padding-top: 2cqh;
  overflow: auto;
}
.choices { display: contents; }
.under button { min-height: 44px; padding: 0 14px; }
.under [aria-pressed=true] { background: var(--go, var(--accent)); color: var(--on-go, #fff); }
.links { position: absolute; inset: auto 8px 2.5cqh; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.links button { min-height: 44px; padding: 0 12px; }
.sub {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5cqh 16px;
  overflow: auto;
  background: var(--veil, var(--bg));
}
/* In the middle, or from the top if it's too long to fit */
.sub h2 { margin: auto 0 12px; font-size: 26px; }
.sub > p { max-width: 420px; margin: 0 0 16px; line-height: 1.5; white-space: pre-line; }
.sub .scores { width: min(288px, 100%); }
.sub > button { flex: none; min-height: 44px; margin-bottom: auto; padding: 0 14px; }
@container (max-height: 400px) {
  .links { bottom: 4px; }
  .links button, .under button { min-height: 36px; }
  .under { bottom: 42px; gap: 4px; padding-top: 4px; }
}
@container (max-width: 340px) {
  .links { gap: 4px; }
  .links button { padding: 0 7px; font-size: 14px; }
}

/* This game */
.start {
  --fg: #f6efe2;
  --bg: #15121d;
  --key: rgb(62 52 74 / .85);
  --go: #e9a13b;
  --on-go: #1d1206;
  --veil: rgb(16 14 24 / .8);
}
.start h1 { color: #f0dcb4; }
.start h1 svg { width: min(80cqw, 110cqh); filter: drop-shadow(0 .8cqh 0 #a4552c) drop-shadow(0 .8cqh 0 #4a2414); }
.field { position: relative; margin-top: 10px; container-type: inline-size; }
.field canvas {
  display: block;
  width: 100%;
  border-radius: 6px;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.playing canvas { cursor: none; }

/* In the empty rows above the bricks */
.money {
  position: absolute;
  top: 1cqw;
  left: 1cqw;
  min-height: max(26px, 6cqw);
  padding: 0 max(8px, 2cqw);
  font-size: max(14px, 3.2cqw);
  font-variant-numeric: tabular-nums;
}
.money:not(.primary) { background: rgb(20 22 28 / .45); color: #ffd76a; }
.money:disabled { opacity: 1; }
/* Easier to hit with a finger than it looks */
.money::after { content: ''; position: absolute; inset: -6px -10px -10px -6px; }

.scores { margin-bottom: 16px; }
.scores p { margin-bottom: 10px; }
.scores form { display: flex; justify-content: center; gap: 8px; margin-bottom: 14px; }
.slots { --slot: 38px; width: calc(var(--slot) * 3); overflow: clip; border-radius: 6px; }
.slots:focus-within { outline: 3px solid #4b8fe2; outline-offset: 2px; }
.scores input {
  /* A letter in each slot. One slot wider than what shows, or the space after the last letter scrolls the first out of view. */
  display: block;
  width: calc(var(--slot) * 4);
  height: 44px;
  padding: 0 0 0 calc((var(--slot) - 4px - 1ch) / 2);
  border: 0;
  border-radius: 0;
  outline: none;
  background: linear-gradient(90deg, var(--key) calc(100% - 4px), transparent 0) 0 0 / var(--slot) 100%;
  color: var(--fg);
  font: 700 26px ui-monospace, monospace;
  letter-spacing: calc(var(--slot) - 1ch);
  text-transform: uppercase;
}
.tabs { display: flex; gap: 4px; margin-bottom: 8px; }
.tabs button { flex: 1; min-height: 32px; padding: 0 4px; font-size: 13px; background: none; }
.tabs [aria-pressed=true] { background: var(--key); }
.scores ol { margin: 0; padding: 0; list-style: none; counter-reset: place; font-variant-numeric: tabular-nums; }
.scores li { display: flex; gap: 10px; padding: 3px 8px; border-radius: 4px; counter-increment: place; }
.scores li::before { content: counter(place); width: 2ch; text-align: right; opacity: .6; }
.scores li span { flex: 1; text-align: left; }
.scores .new { background: var(--accent); color: #fff; }
.scores .none { justify-content: center; opacity: .6; }
.scores .none::before { content: none; }

dialog:has(.shop) { width: min(580px, calc(100% - 20px)); padding: 12px; }
dialog:has(.shop) > .primary { position: sticky; bottom: 0; width: 100%; box-shadow: 0 0 0 12px var(--bg); }
.shop { margin-bottom: 12px; }
.shop p { margin: 0 0 10px; font-size: 14px; }
.shop .funds { font-size: 18px; font-weight: 700; }
.wares { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 6px; margin-bottom: 10px; }
.ware { display: flex; align-items: center; gap: 10px; padding: 4px 10px; text-align: left; }
.ware canvas { width: 30px; height: 30px; flex: none; }
.ware > span { flex: 1; }
.ware small { font-weight: 400; font-size: 12px; }
.ware .about { display: block; }
.ware b { white-space: nowrap; }
`;
