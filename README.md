# Rubble

Knock down every brick with a wrecking ball, catch the rubble, and spend it on powerups. Mouse, touch or keyboard.

![Rubble](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/rubble/releases/latest) into a folder on your site, load its script, and put the game where you want it:

```html
<script type="module" src="/rubble/rubble.js"></script>
<rubble-game style="height: 700px"></rubble-game>
```

It fills the box it's given, so give it a height. The `index.html` in the folder plays it on a page of its own. `icon.svg` and `apple-touch-icon.png` are the game's icons, for your pages to use. The player's ten best games, their initials and the sound setting are kept in `localStorage`, under keys starting with `rubble:`.

During play the game holds on to the mouse pointer so the paddle can't be lost off the edge, and shows that Escape releases it, which also pauses. Where the browser won't allow that, as in a frame without `allow="pointer-lock"`, the paddle follows the pointer anywhere on the page, and a click launches the ball only over the game.

### Your name or logo

Set `byline` for a text under the game's name, and `credits-logo` for a logo on the credits page. With `credits-logo-dark` too, it shows whichever logo suits its background:

```html
<rubble-game byline="by Us" credits-logo="/logo.svg"></rubble-game>
```

### Sound

By itself the game has its own sound button. Set `effects-volume`, from 0 to 1, and it uses that and hides its button. The element's `channels` property lists the sounds it has, `['effects']` here.

```js
document.querySelector('rubble-game').setAttribute('effects-volume', '0.5');
```

### High scores

By itself the game shows only the player's own ten best. To have public scores, set the element's `scores` property to an object that keeps them:

```js
await customElements.whenDefined('rubble-game');
document.querySelector('rubble-game').scores = {
  start () {}, // a new game has begun
  async top (board) { return { week: [], all: [{ initials: 'ABC', score: 500 }] }; },
  async submit (board, initials, score) { /* store it, and return the same as top() */ }
};
```

- Each table has up to ten scores, highest first. `board` is always `'main'` here.
- The game asks for three initials, A to Z, when a score makes either table, and then calls `submit`.
- To turn down some initials, throw an error whose `name` is `InitialsError`, and the game asks for others. After any other error it shows the player's own scores.
- Scores come from the browser, so anyone can make one up. `scores.json`, beside the script, helps you turn down the unbelievable ones: for each board, the `most` a game can earn and the most `perSecond` since it began. They are about three times what a near-perfect player manages.

## Development

`npm install`, then `npm start` to play it, `npm test` and `npm run lint` to check it, and `npm run build` to write it to `dist/`. Pushing a version tag publishes a release.

## License

[MIT](LICENSE)

The logo's lettering is from Bowlby One by Vernon Adams, under the SIL Open Font License.

The mountains are traced from New Zealand terrain data, Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved), licensed under [CC BY 3.0 NZ](https://creativecommons.org/licenses/by/3.0/nz/). It came by way of Mapzen's [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
