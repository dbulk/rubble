export default `
/* In full screen, and on a phone, dark to match the play */
:host(:fullscreen) { --fg: #f6efe2; --bg: #15121d; --key: #3e344a; --line: #4d425c; }
@media (pointer: coarse) { :host { --fg: #f6efe2; --bg: #15121d; --key: #3e344a; --line: #4d425c; } }

/* As wide as its height leaves room for */
.page { width: min(100%, max(calc(200 * var(--px)), (100cqh - calc(72 * var(--px))) * 15 / 16)); margin: 0 auto; padding: calc(10 * var(--px)); }

/* While the game holds the mouse, nothing can be clicked, so this takes the place of the buttons */
.held { display: none; margin: 0; min-height: calc(38 * var(--px)); align-content: center; font-size: calc(14 * var(--px)); text-align: right; }
.holding .held { display: block; }
.holding header button { display: none; }
kbd { padding: 1px calc(6 * var(--px)); border: 1px solid currentcolor; border-radius: calc(4 * var(--px)); font: 600 calc(12 * var(--px)) system-ui, sans-serif; }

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
.field { position: relative; margin-top: calc(10 * var(--px)); container-type: inline-size; }
.field canvas {
  display: block;
  width: 100%;
  border-radius: calc(6 * var(--px));
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.playing canvas { cursor: none; }

/* On a phone held upright, to the edges, with room for a thumb below */
@container (max-width: 500px) and (orientation: portrait) {
  .page { padding: 10px 0 0; }
  header { padding: 0 10px; }
  .field canvas { border-radius: 0; }
}

/* In a wide box the name and buttons go beside the play, which gets the whole height */
@container (min-aspect-ratio: 17/10) {
  .page { width: calc(100cqh * 15 / 16); padding: 0; }
  header {
    position: absolute;
    inset: calc(12 * var(--px)) calc(12 * var(--px)) auto;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
    margin: 0;
    pointer-events: none;
  }
  header h1 { grid-row: 1 / 9; }
  header button { grid-column: 2; pointer-events: auto; }
  .held { grid-column: 2; width: min-content; min-width: calc(100 * var(--px)); }
  .field { margin: 0; }
  .field canvas { border-radius: 0; }
}

/* In the empty rows above the bricks */
.money {
  position: absolute;
  top: 1cqw;
  left: 1cqw;
  min-height: max(calc(26 * var(--px)), 6cqw);
  padding: 0 max(calc(8 * var(--px)), 2cqw);
  font-size: max(calc(14 * var(--px)), 3.2cqw);
  font-variant-numeric: tabular-nums;
}
.money:not(.primary) { background: rgb(20 22 28 / .45); color: #ffd76a; }
.money:disabled { opacity: 1; }
/* Easier to hit with a finger than it looks */
.money::after { content: ''; position: absolute; inset: calc(-6 * var(--px)) calc(-10 * var(--px)) calc(-10 * var(--px)) calc(-6 * var(--px)); }

/* A panel, unlike the shell's other dialogs, as there's a lot to read */
dialog:has(.shop) {
  --fg: inherit;
  --key: inherit;
  width: min(calc(580 * var(--px)), calc(100% - calc(20 * var(--px))));
  padding: calc(12 * var(--px));
  border: 1px solid var(--line);
  border-radius: calc(12 * var(--px));
  background: var(--bg);
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);
}
dialog:has(.shop) h2 { font-size: calc(20 * var(--px)); }
dialog:has(.shop) > .primary, dialog:has(.shop) > .primary + button { position: sticky; bottom: 0; box-shadow: 0 0 0 calc(12 * var(--px)) var(--bg); }
.shop { margin-bottom: calc(12 * var(--px)); }
.shop p { margin: 0 0 calc(10 * var(--px)); font-size: calc(14 * var(--px)); }
.shop .funds { font-size: calc(18 * var(--px)); font-weight: 700; }
.wares { display: grid; grid-template-columns: repeat(auto-fit, minmax(calc(250 * var(--px)), 1fr)); gap: calc(6 * var(--px)); margin-bottom: calc(10 * var(--px)); }
.ware { display: flex; align-items: center; gap: calc(10 * var(--px)); padding: calc(4 * var(--px)) calc(10 * var(--px)); text-align: left; }
.ware canvas { width: calc(30 * var(--px)); height: calc(30 * var(--px)); flex: none; }
.ware > span { flex: 1; }
.ware small { font-weight: 400; font-size: calc(12 * var(--px)); }
.ware .about { display: block; }
.ware b { white-space: nowrap; }
dialog:has(.shop) > .primary { width: calc(100% - 96 * var(--px)); }
dialog:has(.shop) > .primary + button { width: calc(84 * var(--px)); margin-left: calc(12 * var(--px)); padding: 0; }
`;
