# Rubble

Knock down every brick with a wrecking ball, catch the rubble, and spend it on powerups. Mouse, touch or keyboard.

![Rubble](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/rubble/releases/latest) into a folder on your site, load its script, and put the game where you want it:

```html
<script type="module" src="/rubble/rubble.js"></script>
<rubble-game style="height: 700px"></rubble-game>
```

It fills the box it's given, so give it a height. The `index.html` in the folder plays it on a page of its own. The most money earned in a game and the sound setting are kept in `localStorage`, under keys starting with `rubble:`.

During play the paddle follows the mouse anywhere on the page, not just over the game. A click launches the ball only over the game.

### Sound

By itself the game has its own sound button. Set `effects-volume`, from 0 to 1, and it uses that and hides its button. The element's `channels` property lists the sounds it has, `['effects']` here.

```js
document.querySelector('rubble-game').setAttribute('effects-volume', '0.5');
```

## Development

`npm install`, then `npm start` to play it, `npm test` and `npm run lint` to check it, and `npm run build` to write it to `dist/`. Pushing a version tag publishes a release.

## License

[MIT](LICENSE)

The mountains are traced from New Zealand terrain data, Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved), licensed under [CC BY 3.0 NZ](https://creativecommons.org/licenses/by/3.0/nz/). It came by way of Mapzen's [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
