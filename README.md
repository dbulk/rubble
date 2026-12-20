# Rubble

Knock down every brick with a wrecking ball, catch the rubble, and spend it on powerups. Mouse, touch or keyboard.

![Rubble](screenshot.webp)

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/rubble/releases/latest) into a folder on your site and frame it:

```html
<iframe src="/rubble/" title="Rubble" width="100%" height="700"></iframe>
```

It fits whatever size the frame is. The most money earned in a game and the sound setting are kept in `localStorage`, under keys starting with `rubble:`.

### Volume

By itself the game has its own sound button. A page that frames it can set the volume instead: the game says so when it starts, and takes a volume from 0 to 1 whenever the page sends one.

```js
const frame = document.querySelector('iframe');
addEventListener('message', ({ source, data }) => {
  if (source === frame.contentWindow && data?.type === 'game:uses' && data.services.includes('volume')) {
    source.postMessage({ type: 'host:volume', volume: 0.5 }, '*');
  }
});
```

## Development

`npm install`, then `npm start` to play it, `npm test` and `npm run lint` to check it, and `npm run build` to write it to `dist/`. Pushing a version tag publishes a release.

## License

[MIT](LICENSE)

The mountains are traced from New Zealand terrain data, Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved), licensed under [CC BY 3.0 NZ](https://creativecommons.org/licenses/by/3.0/nz/). It came by way of Mapzen's [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
