# Phaser 4 Examples

Over 3,000 small, runnable examples for Phaser 4, from a single sprite to a World3D scene full of billboards. Most are one file that does one thing, so you can read it in a minute, run it, and borrow the bits you need. Wanna see a `rainbow wave title`? There's an example for that.

## Browse them on phaser.io

The examples live at **[phaser.io/oss/examples](https://phaser.io/oss/examples)**, where each one runs in your browser next to its code, with a search and a screenshot of every example. labs.phaser.io, their old home, now sends you there.

phaser.io takes a fresh copy of this repo at each Phaser release, so a new example shows up there with the next one. Can't wait that long? Run them yourself.

## Run them locally

You'll need [Node.js](https://nodejs.org). Then:

```bash
npm install
```

```bash
npm start
```

`npm start` serves the `public` folder at `http://localhost:8080` and opens it in your browser. Press `Ctrl + C` to stop it. The install brings in Puppeteer, and the copy of Chrome it uses for screenshots, so give it a minute.

Got a web server of your own? Point it at `public/` and you're set.

### Which Phaser?

The examples run on `public/build/dev.js`, a build of Phaser's `master` branch, which we update as the engine changes. So they're often a step ahead of the latest release. The Phaser Version menu in the viewer runs an example on an older build instead, handy for checking whether something used to work.

## Add an example

1. Put a `.js` file in a folder of `public/src/`. Its file name is its title, so `public/src/tweens/bouncy ball.js` shows up as "bouncy ball".
2. Run `npm run update`. It rebuilds `public/examples.json`, which lists every example, along with the search index and the list of recent examples.
3. Run `npm run screenshots`. It starts a server of its own on port 8080, and takes a screenshot of every example which hasn't got one.

`npm run screenshots:missing` lists the examples with no screenshot, and `npm run screenshots:black` finds screenshots which came out black.

**Bugs get examples too.** `public/src/bugs/` holds over 340 of them, each checking one bug, and most are named after the GitHub issue they check, such as `7439 text set font family`. The newer ones print a PASS or FAIL line for each thing they check.

## What's where

| Folder | What's in it |
| --- | --- |
| `public/src/` | The examples, in 34 folders, from `actions` to `utils` |
| `public/assets/` | The images, sounds, fonts, atlases and tilemaps they load |
| `public/screenshots/` | A screenshot of each example, at the same path |
| `public/build/` | Phaser builds: `dev.js`, and the older releases in the version menu |
| `public/3.86/`, `public/3.55/`, `public/3.24/` | The examples as they were for those Phaser 3 releases, each with a viewer of its own |
| `showcase-4.3/` | The Phaser 4.3 launch reel, with a README of its own |
| `sdf-comparison/` | The page comparing Graphics drawn with triangles and with signed distance fields, new in 4.3 |
| `tools/`, `search/` | The scripts behind the `npm run` commands, and the search index |

## Using an AI coding agent?

Give it the Phaser agent skills before it starts:

```bash
npx skills add phaser.io
```

They teach Claude Code, Cursor, Codex and most other agents the Phaser 4 API, and warn them off the Phaser 3 habits that break Phaser 4 code. The [skills repo](https://github.com/phaserjs/skills) has the other ways to install them, such as a Claude Code plugin. And this repo makes a handy reference for an agent too: 3,000 examples of Phaser 4 code that runs.

## Found a problem?

An example that's broken, or doesn't do what it says? Open an issue or a pull request here. If it's Phaser itself that's misbehaving, head to the [Phaser repo](https://github.com/phaserjs/phaser/issues) instead.

## License

The code in this repo is MIT licensed. The assets aren't.

Lots of the assets come from classic arcade and computer games, or from open and stock art sites, so you can't use them in your own commercial games, or in any game which carries advertising.
