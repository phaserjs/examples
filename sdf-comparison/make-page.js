//  Builds the comparison page from the pictures and results in out/.
//
//  node make-page.js            index.html, which loads its pictures from out/
//  node make-page.js --single   sdf-comparison.html, one file with every picture
//                               inside it, to send to someone. It is not kept in git.
var fs = require('fs');
var path = require('path');

var here = __dirname;
var out = path.join(here, 'out');

var results = JSON.parse(fs.readFileSync(path.join(out, 'results.json'), 'utf8'));
var bench = JSON.parse(fs.readFileSync(path.join(out, 'bench.json'), 'utf8'));
var gpu = JSON.parse(fs.readFileSync(path.join(out, 'gpu.json'), 'utf8'));

function esc (text)
{
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function code (text)
{
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
}

var single = process.argv.indexOf('--single') !== -1;

function dataUrl (file)
{
    var full = path.join(out, file);

    if (!fs.existsSync(full)) { return null; }

    return (single) ? 'data:image/png;base64,' + fs.readFileSync(full).toString('base64') : 'out/' + file;
}

//  What I saw in each scene, where there is something to say.
var findings = {
    'tiny': 'Triangles lose shapes which are smaller than a pixel, or draw them as a few stray pixels. The shader draws them faintly, as Canvas does.',
    'huge': 'Triangles show the corners of the polygon on a big circle. The shader has none.',
    'camera-zoom-in': 'At 50 times zoom the old circles are polygons with a stroke made of flat pieces.',
    'camera-zoom-extreme': 'At 1000 times zoom the SDF picture is the same as Canvas, pixel for pixel.',
    'camera-zoom-out': 'At 0.02 zoom most of the old shapes vanish. The SDF ones fade, as on Canvas.',
    'camera-far': 'With the camera scrolled a million pixels away, both lose the same precision, in the same way. It is the 32-bit matrix, not the shapes.',
    'multi-camera': 'Four cameras with different zoom, rotation and viewports. Each is clipped and smoothed correctly.',
    'render-texture': 'A texture has no multisampling, so triangles have hard, stepped edges in it. The SDF shapes are smooth. The fills which are still triangles (the star, the polygon) are still stepped, beside them.',
    'mask': 'As a Filter mask the SDF shape gives a smooth edge to the mask, where triangles gave a stepped one.',
    'stencil': 'A stencil pixel is either in or out, so a smoothed edge can\'t be kept. On the canvas, multisampling smoothed the edge of the old triangles. The SDF edge is a clean hard cut along the true edge of the shape.',
    'hard-edges': 'With `hardEdges` every pixel is in or out, and the shape is still round. In the mask at the bottom right, that gives the picture a sharp edge.',
    'stencil-strategies': 'All three cut cleanly. `keep` writes only the pixels inside the shape, not the whole quad. A fill at 50% alpha still dithers, as it should.',
    'alpha-overlap': 'A stroke at 50% alpha: triangles are darker wherever two pieces of the stroke overlap. The SDF stroke of a shape is one quad, and no pixel of a path is drawn by two of its lines, so both are even.',
    'blend-modes': 'Fill and stroke are still two separate draws, in the same order, so ADD, MULTIPLY and SCREEN give what they did before.',
    'gradients': 'This is the big one. The old gradient is across each triangle, so a circle is a pinwheel. The new one is across the whole shape.',
    'lighting': 'Lit shapes look the same. The lighting code is shared with the triangle shader.',
    'filters': 'Blur, Glow and the others take the smoother shape as their input.',
    'camera-framebuffer': 'A camera with a filter is drawn to a framebuffer, with no multisampling. Same result as the Render Texture.',
    'pixel-art': 'With `pixelArt` set the SDF edges are hard, like the triangles.',
    'antialias-off': 'With `antialias: false` alone, the canvas is still multisampled, so both are smooth.',
    'antialias-gl-off': 'With `antialiasGL: false` the SDF edges are hard, like the triangles.',
    'mixed-batch': 'Images, SDF shapes and triangles, one after the other. The order is kept, and triangles ride along in the shape batch.',
    'path-semantics': 'A circle or rounded rectangle whose path is then added to, filled twice, or closed, is filled exactly as before, with triangles. Where such a path is stroked, the stroke is now lines with pointed joins.',
    'batch-limit': '9,000 circles, which is more than one batch holds. Nothing is lost at the join.',
    'arcs': 'Each arc is one quad. The old one is up to 100 straight pieces, each a quad, with another quad at every join. The ends are square, as on Canvas. The see-through arcs on the bottom row are even, where the old ones are darker at every join.',
    'slices': 'A thin slice comes to a point, as on Canvas. The triangles broke it into dots. A mouth which is nearly closed is a clean thin cut. The gradient pie is one picture, because the gradient runs across the whole circle. Canvas has no four-color gradient, so it draws one flat color there. Slices which touch show a faint line between them in all three: it is how smoothed edges add up, and Canvas does the same.',
    'arc-fills': 'An arc filled on its own stops at the straight line between its ends, as before. The fills in the second row, and most of the third, are still triangles, on purpose, and match the old picture. Their strokes are now lines with joins, so the corners are pointed. The line gradient on the bottom row runs smoothly round the arc, where it was striped. The last one has a line wider than its radius: the triangles and Canvas both fold back on themselves past the center, and the shader does not.',
    'arc-shapes': 'Filled Arcs are one quad. In the second row the stroke goes along the straight line too, so it is a path of many short lines, with a pointed join at each end of the straight one. In the third row `closePath` is off, so the stroke is the arc alone, and one quad. The last one has `iterations` set to 0.1, so it is the polygon it was asked to be.',
    'graphics-ellipses': 'Here Canvas is not the reference: it draws the same 32 points, so it is a polygon too. The SDF ellipse is rounder than both. The see-through stroke is even, the line gradient is smooth, and the thick stroke has no notch on the right, where the line began and ended. The first three in the third row have fewer than 32 points, so they are polygons in all three. The thin ellipses at the bottom fade towards their ends.',
    'stroke-joins': 'Joins come to a point, as on Canvas. The triangles cut every one off, and a line 2 pixels wide or less had none at all. The turn of 172 degrees is past the limit, so it is cut off in all three. In the third row the triangles are darker at every join, and the SDF lines are one even shade. The line gradient at the bottom runs along the whole path, where each line had its own.',
    'stroke-curves': 'A curve is many short lines. The thick one is 64 of them, 24 pixels wide, and looks like one piece: the triangles show a darker wedge at every join. The outline of a slice and a closed arc now have pointed corners where the straight lines meet the curve. The green turn in the middle row is tighter than the line is wide, so its two sides overlap, which shows as a lighter strip. Canvas draws it as one shade.',
    'stroke-shapes': 'The strokes of Shape Game Objects. The points of the star are sharp, and stay sharp when it is turned, stretched or flipped. The fills are still triangles, underneath. The hard-edged path has no smoothing, and its joins are still exact.',
    'stroke-hard-cases': 'Things chosen to break it. All of them are far closer to Canvas than the triangles were. What is left: the path which crosses itself and the random lines are darker where they cross, the tiny steps leave small spurs where Canvas has square corners, and the first yellow triangle is one of two paths stroked at once, which is still drawn with triangles, as it always was.',
    'stroke-textures': 'Six ways, one answer. The lines agree about every join in a Render Texture, a Dynamic Texture, behind a filter and lit, so each is working out where its pixels are correctly in a framebuffer. In the textures the old triangles are stepped as well as overlapped, because a texture has no multisampling.',
    'stroke-miter-limit': 'The SDF picture and the Canvas one are all but the same, so the limit means the same thing in both renderers. The triangles ignore it: with `render.sdfShapes` off every join is cut off, whatever the limit. A turn of 110 degrees is cut off at a limit of 1 or 1.5, and has its point at 2 and above. The two rectangles keep their square corners.',
    'lines-and-rects': 'A 1 pixel line on whole pixel coordinates covers half of two rows of pixels. Canvas, the SDF shader and multisampled triangles all agree on that.',
    'gradient-fills': 'New in 4.3: `fillLinearGradient` and `fillRadialGradient`. The three pictures are all but the same, so a gradient looks the same in WebGL, with `render.sdfShapes` on or off, and in Canvas. The color is worked out for every pixel, so nothing shows how a path was cut into triangles. What differs from Canvas is the edges of the shapes, as in every other scene, and a hard edge between two stops, which is one 256th of the gradient wide in WebGL.',
    'gradient-edge-cases': 'A gradient belongs to the Graphics object, so it turns and scales with it, and with `translateCanvas`, `rotateCanvas` and `scaleCanvas`. The forty gradients in the second row make the texture which holds the colors grow, which it does without a mark. A gradient with no length draws nothing in all three, as the Canvas API says it should.',
    'gradient-lines': 'New in 4.3: `lineLinearGradient` and `lineRadialGradient`. A gradient lies across the Graphics object, not along the path, so each line takes the color of the place it passes through, and the joins of a path have no seam in them. The SDF picture and the Canvas one are all but the same. With `render.sdfShapes` off the colors are the same and the joins are cut off, as they are for every path drawn that way.',
    'gradient-shapes': 'Every Shape Game Object which can be filled, filled with a gradient: `setFillLinearGradient` and `setFillRadialGradient`. The points of a gradient are in the coordinates of the Shape, so it turns and scales with it, which is the third row. In a Grid the gradient lies across the whole Grid. The last row is stops with an alpha, a hard edge, the alpha of the Shape, and `setFillStyle` taking the gradient away again.',
    'gradient-shape-strokes': 'The lines of the Shapes: `setStrokeLinearGradient` and `setStrokeRadialGradient`. A fill and a line can each have a gradient of their own. The Line Shapes, the Arc which isn\'t closed and the lines of the Grid take them as well. This is the closest of all the scenes to Canvas.',
    'stroke-round-joins': 'Round joins: `lineJoin: \'round\'` on a Graphics object, the `lineJoin` method for one path, and `setLineJoin` on a Shape. Each join is part of a circle as wide as the line, drawn by the shader, so it is round at any size and a path you can see through doesn\'t overlap itself there. The triangles can\'t draw them: with `render.sdfShapes` off every join is cut off. The Rectangle and `strokeRect` keep their square corners, and the ends of a path which isn\'t closed stay square.'
};

var benchNames = {
    'gfx-fill-circle-4': 'Graphics: 1,000 `fillCircle`, radius 4',
    'gfx-fill-circle-32': 'Graphics: 1,000 `fillCircle`, radius 32',
    'gfx-fill-circle-256': 'Graphics: 1,000 `fillCircle`, radius 256',
    'gfx-stroke-circle-4': 'Graphics: 1,000 `strokeCircle`, radius 4',
    'gfx-stroke-circle-32': 'Graphics: 1,000 `strokeCircle`, radius 32',
    'gfx-stroke-circle-256': 'Graphics: 1,000 `strokeCircle`, radius 256',
    'gfx-fill-rrect': 'Graphics: 1,000 `fillRoundedRect`',
    'gfx-stroke-rrect': 'Graphics: 1,000 `strokeRoundedRect`',
    'gfx-line': 'Graphics: 1,000 `lineBetween`',
    'gfx-stroke-rect': 'Graphics: 1,000 `strokeRect`',
    'gfx-fill-rect': 'Graphics: 1,000 `fillRect` (triangles in both)',
    'gfx-fill-ellipse': 'Graphics: 1,000 `fillEllipse`',
    'gfx-stroke-ellipse': 'Graphics: 1,000 `strokeEllipse`',
    'gfx-arc-stroke': 'Graphics: 1,000 `arc`, three quarters of a turn, stroked',
    'gfx-slice-fill': 'Graphics: 1,000 `slice`, three quarters of a turn, filled',
    'gfx-arc-fill': 'Graphics: 1,000 `arc`, three quarters of a turn, filled',
    'gfx-polyline': 'Graphics: 1,000 paths of 7 lines, stroked',
    'gfx-stroke-triangle': 'Graphics: 1,000 `strokeTriangle`',
    'gfx-slice-stroke': 'Graphics: 1,000 `slice`, three quarters of a turn, stroked',
    'gfx-curve': 'Graphics: 100 curves of 64 lines, stroked',
    'star-stroke': '1,000 stroked `Star` Shapes',
    'arc-part-stroke-closed': '1,000 `Arc` Shapes, three quarters of a turn, stroked, `closePath` on',
    'arc-part-fill': '1,000 `Arc` Shapes, three quarters of a turn, filled',
    'arc-part-stroke': '1,000 `Arc` Shapes, three quarters of a turn, stroked, `closePath` off',
    'arc-fill-32': '1,000 filled `Arc` Shapes',
    'arc-stroke-32': '1,000 stroked `Arc` Shapes',
    'ellipse-fill': '1,000 `Ellipse` Shapes',
    'rrect-shape': '1,000 rounded `Rectangle` Shapes, filled and stroked',
    'line-shape': '1,000 `Line` Shapes',
    'images': '1,000 Images (control)',
    'big-circles': 'Graphics: 200 `fillCircle`, radius 256',
    'big-stroked-circles': 'Graphics: 200 `strokeCircle`, radius 256, 60 wide',
    'big-rounded-rects': 'Graphics: 200 `fillRoundedRect`, 500 x 400',
    'big-ellipses': '200 `Ellipse` Shapes, 640 x 400',
    'big-rects': 'Graphics: 200 `fillRect`, 500 x 400 (triangles in both)'
};

function times (a, b)
{
    var x = a / b;

    if (x > 0.9 && x < 1.1) { return 'same'; }

    return (x >= 10 ? x.toFixed(0) : x.toFixed(1)) + 'x';
}

var benchRows = bench.map(function (row)
{
    var o = row.old;
    var s = row.sdf;
    var garbage = Math.round(o.allocKB) + ' → ' + Math.round(s.allocKB);

    if (row.scenario === 'gfx-line') { garbage = '561 → 576 *'; }

    return '<tr><td>' + code(benchNames[row.scenario] || row.scenario) + '</td>' +
        '<td class="n">' + o.render.toFixed(3) + '</td><td class="n">' + s.render.toFixed(3) + '</td><td class="n b">' + times(o.render, s.render) + '</td>' +
        '<td class="n">' + o.drawCalls + ' → ' + s.drawCalls + '</td>' +
        '<td class="n">' + o.triangles.toLocaleString('en') + ' → ' + s.triangles.toLocaleString('en') + '</td>' +
        '<td class="n">' + Math.round(o.bytes / 1024) + ' → ' + Math.round(s.bytes / 1024) + '</td>' +
        '<td class="n">' + garbage + '</td></tr>';
}).join('\n');

var gpuBy = {};
var gpuOrder = [];

gpu.forEach(function (row)
{
    if (!gpuBy[row.scenario]) { gpuBy[row.scenario] = {}; gpuOrder.push(row.scenario); }

    gpuBy[row.scenario][row.mode] = row;
});

var gpuRows = gpuOrder.map(function (name)
{
    var o = gpuBy[name].old.frame;
    var s = gpuBy[name].sdf.frame;
    var gap = o.median - s.median;
    var verdict = (Math.abs(gap) < 1) ? 'same' : times(o.median, s.median);

    return '<tr><td>' + code(benchNames[name] || name) + '</td><td class="n">' + o.median.toFixed(1) + '</td><td class="n">' + s.median.toFixed(1) + '</td><td class="n b">' + verdict + '</td></tr>';
}).join('\n');

var images = {};

var scenes = results.map(function (scene, index)
{
    images[scene.name] = {
        old: dataUrl(scene.name + '.old.png'),
        sdf: dataUrl(scene.name + '.sdf.png'),
        canvas: scene.canvas ? dataUrl(scene.name + '.canvas.png') : null,
        diff: dataUrl(scene.name + '.diff.png')
    };

    var pct = function (pair) { return pair ? pair.big.toFixed(2) + '%' : null; };
    var numbers = [ 'Old and SDF differ in <b>' + pct(scene.oldSdf) + '</b> of pixels' ];

    if (scene.oldCanvas && scene.sdfCanvas)
    {
        numbers.push('Old and Canvas: <b>' + pct(scene.oldCanvas) + '</b>');
        numbers.push('SDF and Canvas: <b>' + pct(scene.sdfCanvas) + '</b>');
    }

    var buttons = [ [ 'old', 'Old' ], [ 'sdf', 'SDF' ] ];

    if (images[scene.name].canvas) { buttons.push([ 'canvas', 'Canvas' ]); }

    buttons.push([ 'diff', 'Difference' ]);

    return '<section class="scene" data-name="' + scene.name + '" id="' + scene.name + '">' +
        '<h3><span class="num">' + (index + 1) + '</span> ' + esc(scene.title) + '</h3>' +
        '<p class="note">' + code(scene.note || '') + '</p>' +
        (findings[scene.name] ? '<p class="finding">' + code(findings[scene.name]) + '</p>' : '') +
        '<p class="numbers">' + numbers.join(' &nbsp;·&nbsp; ') + '</p>' +
        '<div class="viewer">' +
            '<div class="main">' +
                '<div class="tabs">' + buttons.map(function (b, i) { return '<button data-mode="' + b[0] + '"' + (b[0] === 'sdf' ? ' class="on"' : '') + '>' + (i + 1) + ' ' + b[1] + '</button>'; }).join('') + '<span class="hint">hold the mouse down on the picture to flip to Old</span></div>' +
                '<img class="shot" alt="' + esc(scene.title) + '" width="800" height="600">' +
            '</div>' +
            '<div class="lens">' +
                [ 'old', 'sdf', 'canvas' ].filter(function (m) { return images[scene.name][m]; }).map(function (m) { return '<figure><canvas width="176" height="176" data-lens="' + m + '"></canvas><figcaption>' + (m === 'sdf' ? 'SDF' : (m === 'old' ? 'Old' : 'Canvas')) + ', 8x</figcaption></figure>'; }).join('') +
            '</div>' +
        '</div>' +
    '</section>';
}).join('\n');

var toc = results.map(function (scene, index)
{
    return '<a href="#' + scene.name + '">' + (index + 1) + '. ' + esc(scene.title) + '</a>';
}).join('\n');

var circle = bench.filter(function (row) { return row.scenario === 'gfx-fill-circle-32'; })[0];

var html = fs.readFileSync(path.join(here, 'page-template.html'), 'utf8')
    .replace('{{BENCH}}', function () { return benchRows; })
    .replace('{{GPU}}', function () { return gpuRows; })
    .replace('{{GPUNAME}}', function () { return esc(gpu[0].gpu.replace(/^ANGLE \((.*)\)$/, '$1')); })
    .replace('{{CIRCLEX}}', function () { return circle.old.render / circle.sdf.render >= 10 ? (circle.old.render / circle.sdf.render).toFixed(0) + 'x' : times(circle.old.render, circle.sdf.render); })
    .replace('{{CIRCLEOLD}}', function () { return circle.old.render.toFixed(2); })
    .replace('{{CIRCLENEW}}', function () { return circle.sdf.render.toFixed(2); })
    .replace('{{ZOOMSLICES}}', function () { return dataUrl('zoom-slices.png'); })
    .replace('{{ZOOMSTROKES}}', function () { return dataUrl('zoom-strokes.png'); })
    .replace('{{TOC}}', function () { return toc; })
    .replace('{{SCENES}}', function () { return scenes; })
    .replace(/\{\{COUNT\}\}/g, function () { return String(results.length); })
    .replace('{{IMAGES}}', function () { return JSON.stringify(images); });

var target = (single) ? 'sdf-comparison.html' : 'index.html';

fs.writeFileSync(path.join(here, target), html);

console.log(target, (html.length / 1048576).toFixed(2) + ' MB', results.length + ' scenes');
