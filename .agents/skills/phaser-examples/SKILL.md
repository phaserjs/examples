---
name: "phaser-examples"
description: "Create, refactor, verify, and screenshot Phaser 4 examples and mini-games for the phaserjs/examples repository. Covers coding style, idiomatic Phaser 4 APIs, asset reuse vs generation, modular game structure, playtesting, screenshots, and index updates."
---

# Creating Phaser 4 Examples

Build clean, idiomatic, visually polished Phaser 4 examples and playable mini-games for `phaserjs/examples` (`public/src/...`).

---

## 1. File naming, folders, and project structure

- **Sensible, lowercase file names with spaces** matching existing folders under `public/src/<category>/`:
  - Good: `coyote time and input buffering.js`, `circular vs trimmed box hitbox.js`, `bullet hell patterns.js`
  - Bad: `demo1.js`, `TestCoyote.js`, `my_example_v2.js`
- **Single-file examples (`~70–220` lines):** Use a single self-contained `.js` file with `class Example extends Phaser.Scene`, `config`, and `const game = new Phaser.Game(config);`. Keep each example focused on demonstrating one clear API feature or game mechanic.
- **Modular structure for larger games (`>~350–400` lines):** Do not cram a full game into one 700-line `Game.js`. Split core systems into clean ES modules (`Boot.js`, `Preloader.js`, `MainMenu.js`, `Game.js`, plus focused entity/system classes like `Player.js`, `WaveManager.js`, `InvaderFleet.js`, `Ghost.js`, `Deck.js`, `Pile.js`) wired via `boot.json` and `main.js`. `Game.js` should act as readable glue connecting the core objects and passing references between them.

```js
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
```

---

## 2. Exact coding style

Match the Phaser repository style strictly:

- **Allman braces:** opening `{` on its own line for classes, methods, `if`, `else`, `for`, `while`, and block arrow callbacks.
- **4-space indentation**, single quotes `'...'`, semicolons.
- **Space before `(`** on method and function declarations: `preload ()`, `create ()`, `update (time, delta)`, `spawnEnemy (x, y)`.
- **Double-space inline comments:** `//  Explain why, not trivial syntax`. Include enough clear comments to help readers follow the systems cleanly.
- **Local asset paths only:** NEVER add `this.load.setBaseURL('https://cdn.phaserfiles.com/...')`. Load relative paths directly (`assets/...`, `src/games/firstgame/assets/...`).

---

## 3. Idiomatic Phaser 4 API rules

### Never use `Phaser.*` globals for Scene/runtime systems

Everything inside a running game instance should be accessed through the Scene (`this`) and its plugins, never through the global `Phaser` namespace inside `update()` or scene methods.

- **Keyboard input (NEVER `Phaser.Input.Keyboard.*`):**
  - Use string key names: `this.input.keyboard.addKey('SPACE')`, `this.input.keyboard.addKeys('W,A,S,D')` — never `Phaser.Input.Keyboard.KeyCodes.SPACE`.
  - Use Scene-scoped `Key` events instead of `Phaser.Input.Keyboard.JustDown` / `JustUp`:
    ```js
    this.spaceKey = this.input.keyboard.addKey('SPACE');
    this.spaceKey.on('down', () => this.tryJump());
    this.spaceKey.on('up', () => this.releaseJump());
    ```
    `Key#on('down')` defaults to `emitOnRepeat = false`, so it fires exactly once per key press with zero repeat.
- **Matter.js physics (NEVER `Phaser.Physics.Matter.Matter.*`):**
  - Use `this.matter.body`, `this.matter.world`, `this.matter.add`, `this.matter.constraint`, etc.
- **Permitted global exceptions:** Base classes (`extends Phaser.Scene`, `extends Phaser.Physics.Arcade.Sprite`), constants (`Phaser.AUTO`, `Phaser.TintModes.FILL`, `Phaser.BlendModes.ADD`), and pure stateless utility libraries not injected onto Scene (`Phaser.Math.*`, `Phaser.Utils.*`, `Phaser.Geom.*`, `Phaser.Display.*`, `Phaser.Actions.*`).

### Prefer Phaser helper methods over deep property access

- **Arcade Body contact checks:** Use `body.onFloor()`, `body.onCeiling()`, and `body.onWall()` instead of `body.blocked.down`, `body.blocked.up`, or `body.blocked.left || body.blocked.right`.
- **Sprite animations:** Use `sprite.play('run', true)` and `sprite.stop()` directly on the Sprite instead of `sprite.anims.play(...)` / `sprite.anims.stop()`. (Keep `sprite.anims.pause()` / `sprite.anims.resume()`, which are not proxied onto `Sprite`.)
- **Arcade Sprite / Image component methods:** On objects created via `this.physics.add.sprite`, `this.physics.add.image`, or `physics.add.group().create()`, call methods directly on the Game Object:
  - `sprite.setGravityY(1150)` instead of `sprite.body.setGravityY(1150)`
  - `sprite.setBodySize(w, h)` (never deprecated `setSize`) and `sprite.setOffset(x, y)` instead of `sprite.body.setSize(...)`
  - `sprite.setCircle(r, ox, oy)`, `sprite.setVelocity(...)`, `sprite.setBounce(...)`, `sprite.setImmovable(...)`, `sprite.setDrag(...)`, `sprite.setCollideWorldBounds(...)`
  - `sprite.disableBody(true, true)` / `sprite.enableBody(true, x, y, true, true)` instead of manually juggling `setActive(false).setVisible(false); body.enable = false;`
  - *Exception:* Shapes and Containers enabled with `this.physics.add.existing(obj)` do NOT mix in Arcade components — keep `obj.body.set*` on those, and keep `sprite.body.setAllowGravity(false)` since `setAllowGravity` lives on `Body` only.
- **Rotation in radians:** Use `sprite.setRotation(radians)` directly instead of `sprite.setAngle(Phaser.Math.RadToDeg(radians))`.

### Phaser 4 breaking changes (zero removed Phaser 3 APIs)

- **`setTintFill` is REMOVED:** Use `sprite.setTint(color).setTintMode(Phaser.TintModes.FILL)` and reset with `sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY)` (or `clearTint()`).
- **`group.children.each` is REMOVED:** `group.children` is a native JS `Set`. Iterate with `group.children.forEach(...)` or `for (const child of group.children)`.
- **`this.add.particles(key).createEmitter(...)` is REMOVED:** Use `this.add.particles(x, y, key, config)` (set `emitting: false` for bursts and call `emitter.explode(count, x, y)` or `emitter.emitParticleAt(x, y, count)`).
- **`postFX` / `setPostPipeline` are REMOVED:** Use `obj.enableFilters()`, then `obj.filters.internal.addColorMatrix()` (call `.colorMatrix.sepia()`, `.colorMatrix.grayscale(1)`, `.colorMatrix.reset()` on the controller's `.colorMatrix`), `obj.filters.external.addGlow(...)`, `.addBlur(...)`, `.addPixelate(...)`.
- **`RenderTexture` / `DynamicTexture` deferred buffer:** Call `.render()` after `.fill()`, `.stamp()`, `.erase()`, or `.draw()` to commit commands.
- **`this.add.grid(...)`:** No `.setOutlineStyle()` method — pass outline colour and alpha to the constructor and use `.setAltFillStyle(color, alpha)`.
- **Arcade `overlap(group, sprite, cb)` argument swap:** Always pass `(sprite, group, (sprite, child) => ...)` so the callback parameter order matches your arguments.
- **`PhysicsGroup.add(child)`:** Resets velocity via group defaults — always set velocity *after* adding a child to a physics group.
- **`Display.Color.HSVColorWheel()`:** Returns plain `{ r, g, b, a, color }` objects, not `Color` instances.

---

## 4. Assets: reuse first, generate properly when needed

### Reuse existing assets whenever they truly fit

Always check `public/assets/` before creating anything new, and inspect the actual image dimensions and frames (do not assume an atlas has a complete set, and do not upscale tiny 22×22 sprites into large game pieces).

- **Always use the animated Phaser dude** (NEVER static `assets/sprites/phaser-dude.png`):
  ```js
  this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
  ```
  Create `dude-left` (frames `0–3`), `dude-turn` (frame `4`), and `dude-right` (frames `5–8`), guarding with `if (!this.anims.exists('dude-left'))`.
- **Check sprite facing direction** before wiring rotation/movement (for example, `assets/sprites/shmup-ship.png` faces UP; `assets/sprites/shmup-ship2.png` faces RIGHT).
- **Reliable verified local assets (`public/assets/`):**
  - *Backgrounds (`assets/skies/`):* `sky1.png`, `sky2.png`, `sky4.png`, `space2.png`, `space3.png`, `spookysky.jpg`, `cavern1.png`, `darkstone.png`, `sunset.png`, `underwater1.png`, `underwater2.png`, `casinotable.png`, `grass.jpg`; seamless TileSprites: `deep-space.jpg`, `starfield.png`, `nebula.jpg`, `mountains-tile.png`, `ms3-sky.png`, `ms3-trees.png`, `grid.png`.
  - *Atlases (`assets/atlas/`):* `match3.png/.json` (fruits, gems, icons — banana `12`, kiwi `14`, strawberry `16`, pineapple `15`, grapes `09`, orange `13`, cherries `11`, apple `10`), `cards.png/.json` (full 54-card deck), `monsters.png/.json` (RPG heroes & monsters), `jellies.png/.json`.
  - *Animations & particles:* `assets/animations/knight.png/.json` (`idle`, `run`, `attack_A`, `guard`, `get_hit`, `die`, `zeroPad: 4`), `assets/particles/flares.png/.json` (`red`, `yellow`, `blue`, `green`, `white` with `blendMode: 'ADD'`).
  - *UI:* `assets/ui/nine-slice.png/.json`, `assets/ui/dark-ui.png/.json`, `assets/fonts/bitmap/atari-classic.png/.xml`.

### Generating new assets

When suitable art does not exist in `public/assets/`:

- Generate clean, cohesive sprites on transparent backgrounds matching the example's visual style.
- **Pre-scale generated images offline using `sharp` (or a Node image tool) to their exact target display dimensions.** Never drop raw 1024px generated PNGs into `public/assets/` and shrink them with `setScale(0.06)` in code — offline Lanczos/sharp resampling looks far sharper and keeps downloads lightweight.
- Store game-specific generated assets neatly under `public/assets/games/<game-name>/` (or alongside the game's folder).

### Audio discipline

- Keep API and mechanic examples **silent by default** unless audio is directly part of the mechanic (e.g. rhythm timing).
- **Avoid shrill 8-bit chiptune square-wave synth beeps**, especially in puzzle or casual games.
- When audio adds value, prefer real audio files already in `public/assets/audio/` (for example, the synced 125 BPM 7.68s stems in `assets/audio/tech/` or clean samples in `assets/audio/stacker/` and `assets/audio/SoundEffects/`). Always handle Web Audio autoplay lock (`this.sound.locked`, `this.sound.context.resume().then(...)`) and expose a clear, obvious mute/toggle button.

---

## 5. Design, visual polish, and playability

- **Dual-mode design for standalone examples:**
  - Every example should look lively, populated, and immediately communicate its mechanic within `700–1000ms` (auto-demo, patrolling, pre-warmed patterns, or populated state) so both first impressions and automated screenshots look great.
  - Every example must also be genuinely interactive (Arrows + WASD + mouse/touch where sensible), switching smoothly out of auto-demo on the player's first input.
- **Clean `800 × 600` canvas layout:** Rich backdrop, crisp top title (`y ≈ 26–32`), concise bottom controls footer (`y ≈ 562–570`), zero clipped text, and zero overlapping HUD elements.
- **Playtest real edge cases before finishing:**
  - Physics towers/stacks must stand completely still until acted upon (no overlapping bodies or frame-1 auto-impulses).
  - Dragging interactive handles/pins must abort background click spawns.
  - Puzzles (sliding tiles, etc.) must start genuinely scrambled and guaranteed solvable.
  - Ladders and one-way platforms must let the character climb cleanly without snagging on platform undersides.
  - Reset / replay keys (`R`) must re-enable or cleanly recreate entities without crashing on destroyed sprites.
  - Click-to-switch controls mentioned in the HUD must actually work on the canvas, not only on a tiny button.

---

## 6. Verification, screenshots, and index updates

Never consider a new or modified example done until every step below passes:

1. **Run locally against the Phaser 4 dev build:** Serve `public/` via `http-server public -a 127.0.0.1 -p 8089 -c-1 -s` and load:
   - Single-file examples: `http://127.0.0.1:8089/phaser4-view.html?src=<encodeURIComponent(relSrc)>&v=dev`
   - Multi-file games: `http://127.0.0.1:8089/boot.html?src=<encodeURIComponent('src/games/<name>/boot.json')>`
2. **Verify zero runtime issues in headless Chromium:**
   - **0** `pageerror` exceptions
   - **0** `console.error` logs
   - **0** failed network requests (`HTTP >= 400`)
   - Non-blank canvas, plus interactive simulation of clicks, drags, and key presses for any interactive mechanic or bug fix.
3. **Capture and save matching screenshots under `public/screenshots/`:**
   - Mirror the source path in lowercase with `.png`:
     - Single-file: `public/src/<category>/<name>.js` -> `public/screenshots/<category>/<name>.png`
     - Multi-file game: `public/src/games/<name>/boot.json` -> `public/screenshots/games/<name>/boot.png`
   - Compress cleanly with `sharp` (`compressionLevel: 9`) and **visually inspect** every new screenshot (or a contact sheet) to confirm framing, readability, and zero visual glitches.
4. **Update the examples browser JSON:**
   - Run `npm run update` (executes `build.js`, regenerating `public/examples.json`, `public/documentIndex.json`, and `public/recent-examples.json`).
   - Confirm the new cards and thumbnails load cleanly in `http://127.0.0.1:8089/phaser4-index.html` with zero broken images.
5. **Git hygiene before committing:**
   - Stage ONLY your intentional files (`public/src/...`, `public/assets/...`, `public/screenshots/...`, and updated JSON indexes).
   - NEVER commit local dev build artifacts (`public/build/dev.js`, `public/build/phaser.js.map`), unrelated local WIP files, or local agent folders (`.agents/`, `tutorials/`).
   - If unrelated untracked WIP examples exist in `public/src/`, ensure `public/examples.json` and `public/documentIndex.json` do not contain broken pointers to them.
