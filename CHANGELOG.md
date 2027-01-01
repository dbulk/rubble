# Changelog

## v0.9.0 - 2026-12-31

- From level 6, the more powerups you've bought, the more the ball speeds up with each hit of the paddle, and the faster it can get. It still starts at the same speed

## v0.8.0 - 2026-12-29

- Credits links to the game's code, its license and what it's made with, each in a new tab
- For sites: your logo goes on the credits page, with `credits-logo` and `credits-logo-dark`. `byline-logo` and `byline-logo-dark` are gone

## v0.7.1 - 2026-12-28

- A new level starts as soon as you press Start, without the count, as the ball waits for you to launch it
- Every powerup that's on, good or bad, ends when you clear the level, as it does when you lose the ball

## v0.7.0 - 2026-12-28

- The name of each level's mountain is in the bottom corner
- Every level starts with at least three balls, and any extra ones are kept
- Long beam and Slow last until the end of the level, unless you lose the ball, and Heavy ball lasts 10 seconds instead of 7
- The 25 shapes now come one after another, from the wall to the citadel, and the random patterns start at level 26
- On a phone, dragging below the play moves the paddle without scrolling the page
- While the game holds the mouse, two fingers on a trackpad no longer go back a page

## v0.6.1 - 2026-12-24

- On a phone held upright, the play reaches the edges, with room for your thumb below. Sideways, it takes the whole height
- Menu, on the pause screen, goes back to the start screen, where you can resume
- For sites: the game fires `startopen` and `startclose` as its start screen opens and closes, so your page can make room for the play

## v0.6.0 - 2026-12-24

- Full screen is bigger: the play takes the whole height of a wide screen, dark at the sides, with sharper drawing, and the buttons and text are larger to match

## v0.5.2 - 2026-12-24

- For sites: the screenshot shows only the play, without the title and buttons

## v0.5.1 - 2026-12-23

- For sites: set `byline` or `byline-logo` to put your name or logo on the start screen. It no longer says who made the game, which is under Credits

## v0.5.0 - 2026-12-22

- After a pause or the shop, a 3, 2, 1 shows over the game before play carries on, so you can see where the ball is
- The game opens on a start screen of its own, with a game playing itself behind it. High scores, how to play and credits open inside it
- The end of a game shows over the dimmed game, with no box around it

## v0.4.0 - 2026-12-22

- Playing by mouse, the game holds on to the pointer again, so you can't lose it off the edge. It now says so on screen: press Esc to release it and pause, or P to stay in full screen
- The game fills the height of a big screen
- The sound button works while the game is paused
- Playing in two tabs no longer loses high scores
- Pressing Escape while entering your initials no longer loses your public score
- For sites: removing the game from the page also stops its audio
- For sites: a game that is moved, or taken off the page and put back, is paused where it was

## v0.3.1 - 2026-12-21

- The game has its own icon for browser tabs and home screens

## v0.3.0 - 2026-12-21

- High scores: your own ten best are kept, with the day you got them. See them from the opening screen or after a game
- On a site that keeps public scores, make this week's or the all-time top ten and put your initials on it
- For sites: set the element's `scores` property to keep public scores

## v0.2.1 - 2026-12-21

- The mouse pointer is free again while you play. The paddle follows it anywhere on the page, and you can click Pause and your money

## v0.2.0 - 2026-12-20

- While you play, the mouse pointer stays with the game, so the paddle can't slip away off the edge. Escape lets go and pauses
- On a page with other things on it, the game's messages and shop cover only the game, not the whole page
- For sites: the game is an element, `<rubble-game>`, to put straight into a page, and its volume is set with an attribute

## v0.1.0 - 2026-12-20

- Catch the rubble that falls from broken bricks for money, which replaces points. Bigger pieces and harder bricks are worth more, and your best is the most you've earned in a game
- Spend it on powerups in the shop, between levels or any time by tapping your money or pressing B. Each one you buy is hidden in every level from then on, and every third brings a bad one along. Sorting gets rid of bad ones
- Catch the round ones: long beam, slow, multiball, magnet, safety net, heavy ball, dynamite and extra ball. Dodge the diamonds: short beam and fast
- Level and spare balls are drawn in the scene, with the balls as icons
- 20 more shapes to knock down, from a kiwi to a citadel, with random patterns in between that are different every game and never run out
- Greenstone takes four hits and fiery basalt five
- Every level has its own New Zealand mountains behind the bricks, 50 scenes in all
- Bricks are textured stone, and break into jagged chunks, grit and dust
- The paddle is a riveted steel beam and the ball is a wrecking ball that turns as it flies
- The ball starts at the same speed on every level

## v0.0.1 - 2026-12-20

First release.

- Knock down every brick with a wrecking ball, by mouse, touch or keyboard
- Five levels, from a wall to a temple, that repeat faster after the last
- Three kinds of stone, taking one to three hits and cracking on the way
- Keeps your best score
- Sound, with a volume that the page around the game can set
