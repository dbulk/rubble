export default `
/* As wide as its height leaves room for */
.page { width: min(100%, max(200px, (100cqh - 72px) * 15 / 16)); margin: 0 auto; padding: 10px; }

/* While the game holds the mouse, nothing can be clicked, so this takes the place of the buttons */
.held { display: none; margin: 0; min-height: 38px; align-content: center; font-size: 14px; text-align: right; }
.holding .held { display: block; }
.holding header button { display: none; }
kbd { padding: 1px 6px; border: 1px solid currentcolor; border-radius: 4px; font: 600 12px system-ui, sans-serif; }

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

/* A panel, unlike the shell's other dialogs, as there's a lot to read */
dialog:has(.shop) {
  --fg: inherit;
  --key: inherit;
  width: min(580px, calc(100% - 20px));
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--bg);
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);
}
dialog:has(.shop) h2 { font-size: 20px; }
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
