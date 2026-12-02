# Graphics and Shapes with signed distance fields: the comparison

From Phaser 4.3 the WebGL Renderer draws the shapes of Graphics and Shape Game Objects with signed distance fields, rather than cutting them into triangles. This folder holds the page which compares the two, and everything needed to build it again.

Open `index.html` to read it. It works from disk.

Every scene on the page is drawn three times: by the WebGL Renderer with triangles (`render: { sdfShapes: false }`), by the WebGL Renderer with signed distance fields, and by the Canvas Renderer, which is the reference for the shape a thing should be.

## What is here

| File | What it is |
|---|---|
| `index.html` | The page. It loads its pictures from `out/`. |
| `page-template.html` | The words and the layout of the page. |
| `make-page.js` | Builds the page from the template and the results in `out/`. |
| `scenes.js` | The scenes. Add one here and it is captured and put on the page. |
| `capture.html` | Draws one scene with one renderer and saves a picture of it. |
| `makediff.html` | Compares the pictures and saves `out/results.json`. |
| `gpu.html` | Times whole frames, including the wait for the GPU. |
| `bench.js`, `bench-all.js` | Time rendering in Node, with the performance harness of the phaser repo. |
| `example.html` | Runs an example from this repo with the build in the phaser repo. |
| `server.js` | Serves all of the above. Local only. |
| `out/` | The pictures and the results. |

## Building it again

It needs the phaser repo beside this one, with a build in `build/phaser.js`. Set `PHASER_REPO` to use one somewhere else.

```bash
node server.js
```

Capture every scene, three ways. This takes about ten seconds, and ends on a page which says the results were saved:

```
http://localhost:8092/capture.html?scene=0&mode=old&auto=1
```

Then build the page:

```bash
node make-page.js
```

`node make-page.js --single` builds `sdf-comparison.html` instead, which is one file with every picture inside it, to send to someone. It is 17 MB, so it is not kept in git.

## The timings

The tables on the page come from `out/bench.json` and `out/gpu.json`.

`node bench-all.js` runs every scenario in Node, with triangles and then with signed distance fields, one at a time, and saves `out/bench.json`. Name scenarios on the command line to run only those.

`gpu.html?scenario=<name>&sdf=0` and `&sdf=1` time one scenario in the browser. Run one at a time, with the page in view. A browser slows a page it thinks nobody is looking at, and the numbers are then several times too big, for both.

To run one example:

```
http://localhost:8092/example.html?src=game objects/graphics/sdf shapes/clock.js
```
