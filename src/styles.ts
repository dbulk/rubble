export default `
:host {
  --fg: #1b1b1b;
  --bg: #fff;
  --line: #d0d3d6;
  --key: #dfe2e5;
  --accent: #2f6fbd;
  display: block;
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

/* As wide as the window leaves it tall */
.page { width: min(100%, max(200px, (100dvh - 104px) * 15 / 16), 800px); margin: 0 auto; padding: 10px; }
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

dialog {
  width: min(320px, calc(100vw - 32px));
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg);
  color: var(--fg);
  text-align: center;
}
dialog::backdrop { background: rgb(0 0 0 / .45); }
h2 { margin: 4px 0 8px; font-size: 20px; }
dialog p { margin: 0 0 18px; line-height: 1.5; white-space: pre-line; }

/* This game */
.status { display: flex; justify-content: space-between; margin: 8px 0; font-variant-numeric: tabular-nums; }
canvas {
  display: block;
  width: 100%;
  border-radius: 6px;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.playing canvas { cursor: none; }
`;
