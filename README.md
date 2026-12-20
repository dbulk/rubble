# Game Template

Tap 1 to 9 in order, as fast as you can.

![Game Template](screenshot.webp)

## Make a game from this

Delete this section when you're done.

1. Press **Use this template** on GitHub and clone the new repo.
2. Put the game's name in. This covers the package, page title, storage keys and this file:

   ```sh
   git grep -lz -i 'game.template' | xargs -0 perl -pi -e 's/game-template/my-game/g; s/Game Template/My Game/g'
   ```

3. Change the description, here and in `package.json`, and the icon in `src/index.html`.
4. Replace the placeholder game: `game.ts`, its test, the tones in `sound.ts`, the end of `styles.ts`, and most of `main.ts`. Delete what the game doesn't use.
5. Replace `screenshot.webp`. Releases need one.

## Put it on your site

Unzip the [latest release](https://github.com/dbulk/game-template/releases/latest) into a folder on your site and frame it:

```html
<iframe src="/game-template/" title="Game Template" width="100%" height="700"></iframe>
```

It fits whatever size the frame is. The best time and sound setting are kept in `localStorage`, under keys starting with `game-template:`.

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
