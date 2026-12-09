# Phaser 4.3 showcase

A launch reel for Phaser 4.3, which runs live in Phaser 4.3. It waits for a click, then plays for
2 minutes 40 seconds in time with its soundtrack, and ends on a card you can click to play it again.
It is drawn at 1920 x 1080 and scaled to fit whatever element holds it.

## Build and run

```bash
npm install
```

```bash
npm run build
```

This writes `dist/`, which is all that is needed to host it: `index.html`, `phaser.min.js`,
`showcase.min.js` (the source, bundled and minified by esbuild), `fonts/` and `assets/`. About 12 MB,
of which the music is 3.4 MB. Serve `dist/` with any static server. `npm run dev` rebuilds as the
source changes.

`vendor/phaser.min.js` is a build of Phaser `master` at the 4.3 release. Replace it with the released
`phaser.min.js` once 4.3.0 is out.

## Putting it on a page

Either give an element the id `phaser-showcase`, and load the two scripts after it, as `dist/index.html` does:

```html
<div id="phaser-showcase" style="width: 100%; aspect-ratio: 16 / 9"></div>
<script src="phaser.min.js"></script>
<script src="showcase.min.js"></script>
```

or leave that id out, and start it yourself. `path` is the folder which holds `assets/` and `fonts/`:

```js
PhaserShowcase.start({ parent: 'hero', path: '/showcase-4.3/' });
```

Nothing plays until the visitor clicks, since a browser won't start sound before that.

## Working on it

- `?mute` runs it without sound, on the system clock.
- `?bar=21` starts it at a bar of the soundtrack, after the click.
- `PHASER_SHOWCASE` is the Scene. `PHASER_SHOWCASE.run(48)` jumps to a bar.

To record it, open `dist/index.html` in a window of 1920 x 1080 and capture the tab with its audio.

## How it is put together

The soundtrack is at a steady 128 BPM, so everything is timed in its bars (`src/config.js`). The clock
is the audio clock, so the picture can't drift from the music.

| Bars | Act | What it shows |
| --- | --- | --- |
| before | `acts/Gate.js` | The launch pad, and the button. A Sky with stars, and shapes drawn with signed distance fields. |
| 0 to 21 | `acts/Boot.js` | The show types its own code: a game, a Sky, the logo in the dark, lit by three moving lights from its normal map (one follows the pointer), the shapes and the quad each is drawn in, a World3D, 700 cubes. |
| 21 to 48 | `acts/Flyby.js` | The drop. A flight around a castle in a lake of lava (`world/Castle.js`): tiled lights, shadows, normal maps, glow, particles, a rocket built from lathes. |
| 48 to 63 | `acts/Numbers.js` | What got faster, each number with the thing it measures running behind it: 2000 Arcade bodies, 1000 stroked circles, 4000 lit Images under 12 lights. |
| 63 to 69 | `acts/Thanks.js` | The quiet passage. The Earth at night, and a thank you to everyone who has used Phaser. |
| 69 to 85 | `acts/Lap.js` | A lap through all of it, with the Phaser character in his rocket, and a line of greetings. |
| 85 on | `acts/End.js` | The logo, the version, and where to get it. |

`Show.js` is the one Scene. `Act.js` is what an act is: cues set against bars. `Post.js` is the custom
filter on the camera (lens, grain, vignette, glitch, flash). `CodeLine.js` is the panel which types code.

Every number on screen is from `changelog/v4/4.3/CHANGELOG-v4.3.0.md` in the Phaser repo. If one
changes there, change it in `acts/Numbers.js`, `acts/Boot.js` and `acts/Flyby.js`.

## The assets

`source/` holds what the assets were made from, each with the prompt which made it beside it
(`.prompt.txt`, and `textures/prompts.txt` for the textures). `node tools/process-assets.mjs` turns
them into `assets/`.

- The music, `source/music/trailer-a.mp3`, was generated with Mureka. `demo-a` and `demo-b` are two
  others which weren't used: their tempo wanders, so cues can't be set against them.
  `tools/analyze-music.mjs` and `tools/check-grid.mjs` are how the tempo and the bars were found.
- The sky, the Earth, the textures and their normal maps, the sound effects, and two of the pictures
  of the Phaser character (in his rocket, and waving) were generated. The other two pictures of him,
  and the logo, are from the phaser.io site.
- The logo's normal map, `assets/img/logo-n.webp`, is made from the logo by `node tools/logo-normal.mjs`:
  its height is how solid and how light each pixel is, softened. Run it again if the logo changes.
- The flares are from the Phaser examples.
- The fonts are Unbounded and JetBrains Mono, both under the SIL Open Font License, from the
  `@fontsource` packages.
