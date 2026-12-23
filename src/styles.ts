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

/* This game */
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

dialog .other { margin: 0 8px 0 0; }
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
