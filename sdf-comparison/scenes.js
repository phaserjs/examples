//  The scenes which test the SDF shapes prototype.
//
//  Each one is drawn three times: by the WebGL renderer with triangles (old),
//  by the WebGL renderer with signed distance fields (sdf), and by the Canvas
//  renderer, which is the reference for the shape a thing should be.
//  `canvas: false` is for scenes which use things the Canvas renderer can't do.

var seed = 12345;

function rnd ()
{
    seed = (seed * 1664525 + 1013904223) >>> 0;

    return seed / 4294967296;
}

function between (a, b)
{
    return a + rnd() * (b - a);
}

function color ()
{
    var palette = [ 0xffcc00, 0xff5577, 0x55ddff, 0x88ff66, 0xffffff, 0xcc88ff, 0xff9944 ];

    return palette[Math.floor(rnd() * palette.length)];
}

//  A set of shapes which uses every kind of primitive. Many scenes draw it.
function sampler (g)
{
    g.fillStyle(0xffcc00, 1);
    g.fillCircle(80, 80, 60);

    g.lineStyle(6, 0xffffff, 1);
    g.strokeCircle(80, 80, 60);

    g.fillStyle(0x55ddff, 1);
    g.fillRoundedRect(170, 20, 180, 120, 30);

    g.lineStyle(3, 0xff5577, 1);
    g.strokeRoundedRect(170, 20, 180, 120, { tl: 0, tr: 40, bl: 20, br: 60 });

    g.fillStyle(0x88ff66, 1);
    g.fillRect(380, 20, 100, 120);

    g.lineStyle(8, 0xcc88ff, 1);
    g.strokeRect(400, 40, 120, 80);

    g.lineStyle(2, 0xffffff, 1);
    g.lineBetween(20, 170, 520, 190);

    g.lineStyle(1, 0xffcc00, 1);
    g.lineBetween(20, 185, 520, 160);

    g.fillStyle(0xff9944, 1);
    g.fillTriangle(540, 140, 600, 20, 660, 140);

    g.fillStyle(0xff5577, 1);
    g.fillEllipse(720, 80, 90, 130);

    g.lineStyle(4, 0x55ddff, 1);
    g.beginPath();
    g.moveTo(540, 170);
    g.lineTo(600, 190);
    g.lineTo(660, 160);
    g.lineTo(760, 190);
    g.strokePath();
}

var SCENES = [];

SCENES.push({
    name: 'circles',
    title: 'Circles, from half a pixel to 55 pixels',
    note: 'Rows: filled, stroked 1 wide, stroked 3 wide, stroked half a pixel wide, filled and stroked at 60% alpha.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var radii = [ 0.5, 1, 1.5, 2, 3, 5, 8, 13, 21, 34, 55 ];
        var widths = [ 0, 1, 3, 0.5 ];
        var x, i, r;

        for (var row = 0; row < 4; row++)
        {
            x = 20.3;

            for (i = 0; i < radii.length; i++)
            {
                r = radii[i];

                if (row === 0)
                {
                    g.fillStyle(0xffcc00, 1);
                    g.fillCircle(x + r, 60 + row * 118, r);
                }
                else
                {
                    g.lineStyle(widths[row], 0xffffff, 1);
                    g.strokeCircle(x + r, 60 + row * 118, r);
                }

                x += r * 2 + 14.37;
            }
        }

        x = 30;

        for (i = 4; i < radii.length; i++)
        {
            r = radii[i];

            g.fillStyle(0xff5577, 0.6);
            g.fillCircle(x + r, 535, r);
            g.lineStyle(6, 0xffffff, 0.6);
            g.strokeCircle(x + r, 535, r);

            x += r * 2 + 26;
        }
    }
});

SCENES.push({
    name: 'rounded-rects',
    title: 'Rectangles with rounded corners',
    note: 'Row 1 filled. Row 2 stroked 4 wide. Row 3 stroked 1 wide. Row 4: a thick stroke on a small radius, a radius longer than half the side, corners which curve inwards, and some very small ones. The last two kinds are still drawn as triangles.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var radii = [ 20, { tl: 0, tr: 30, bl: 10, br: 45 }, 45, 0 ];
        var i;

        for (i = 0; i < 4; i++)
        {
            g.fillStyle(0x55ddff, 1);
            g.fillRoundedRect(20 + i * 195, 20, 170, 90, radii[i]);

            g.lineStyle(4, 0xffcc00, 1);
            g.strokeRoundedRect(20 + i * 195, 140, 170, 90, radii[i]);

            g.lineStyle(1, 0xffffff, 1);
            g.strokeRoundedRect(20.5 + i * 195, 260.5, 170, 90, radii[i]);
        }

        g.lineStyle(24, 0xff5577, 0.8);
        g.strokeRoundedRect(40, 400, 150, 120, 10);

        g.fillStyle(0x88ff66, 1);
        g.fillRoundedRect(230, 390, 110, 60, 50);
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRoundedRect(230, 480, 110, 60, 50);

        g.fillStyle(0xcc88ff, 1);
        g.fillRoundedRect(380, 390, 150, 90, { tl: -24, tr: 24, bl: 24, br: -24 });
        g.lineStyle(3, 0xffffff, 1);
        g.strokeRoundedRect(380, 500, 150, 70, { tl: -20, tr: 20, bl: 20, br: -20 });

        var sizes = [ 3, 5, 8, 12, 18, 26 ];
        var x = 570;

        for (i = 0; i < sizes.length; i++)
        {
            g.fillStyle(0xffcc00, 1);
            g.fillRoundedRect(x, 400, sizes[i] * 1.5, sizes[i], sizes[i] / 3);
            g.lineStyle(1, 0xffffff, 1);
            g.strokeRoundedRect(x, 450, sizes[i] * 1.5, sizes[i], sizes[i] / 3);

            x += sizes[i] * 1.5 + 9;
        }

        g.fillStyle(0xff9944, 0.7);
        g.fillRoundedRect(580, 500, 180, 70, 22);
        g.lineStyle(10, 0xffffff, 0.7);
        g.strokeRoundedRect(580, 500, 180, 70, 22);
    }
});

SCENES.push({
    name: 'lines-and-rects',
    title: 'Lines, stroked rectangles and filled rectangles',
    note: 'Fans of lines 1, 3 and half a pixel wide. Level lines on whole pixels and on half pixels, from a quarter of a pixel to 8 wide. Stroked rectangles at 60% alpha: the old corners are drawn twice. A grid of filled rectangles which touch, at positions between pixels: there must be no gaps.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i, a;
        var fans = [ [ 120, 120, 1 ], [ 360, 120, 3 ], [ 600, 120, 0.5 ] ];

        fans.forEach(function (fan)
        {
            g.lineStyle(fan[2], 0xffffff, 1);

            for (i = 0; i < 24; i++)
            {
                a = i * Math.PI / 12;
                g.lineBetween(fan[0] + Math.cos(a) * 12, fan[1] + Math.sin(a) * 12, fan[0] + Math.cos(a) * 105, fan[1] + Math.sin(a) * 105);
            }
        });

        var widths = [ 0.25, 0.5, 1, 2, 4, 8 ];

        for (i = 0; i < widths.length; i++)
        {
            g.lineStyle(widths[i], 0xffcc00, 1);
            g.lineBetween(20, 260 + i * 14, 180, 260 + i * 14);
            g.lineBetween(200, 260.5 + i * 14, 360, 260.5 + i * 14);
            g.lineBetween(390 + i * 14, 250, 390 + i * 14, 340);
            g.lineBetween(490.5 + i * 14, 250, 490.5 + i * 14, 340);
        }

        var strokes = [ 1, 2, 5, 12 ];

        for (i = 0; i < strokes.length; i++)
        {
            g.lineStyle(strokes[i], 0x55ddff, 0.6);
            g.strokeRect(600 + i * 6, 250 + i * 6, 170 - i * 34, 90 - i * 22);
        }

        //  White underneath shows any gap between the cells.
        g.fillStyle(0xffffff, 1);
        g.fillRect(18, 378, 330, 204);

        for (var cy = 0; cy < 11; cy++)
        {
            for (var cx = 0; cx < 18; cx++)
            {
                g.fillStyle(((cx + cy) % 2) ? 0x223355 : 0x2a3d66, 1);
                g.fillRect(20.3 + cx * 18.1, 380.7 + cy * 18.1, 18.1, 18.1);
            }
        }

        g.lineStyle(6, 0xff5577, 1);
        g.beginPath();
        g.moveTo(380, 400);

        for (i = 1; i < 9; i++)
        {
            g.lineTo(380 + i * 24, (i % 2) ? 460 : 400);
        }

        g.strokePath();

        g.lineStyle(2, 0xffffff, 1);
        g.strokeTriangle(380, 570, 450, 480, 520, 570);
        g.fillStyle(0x88ff66, 1);
        g.fillTriangle(540, 570, 610, 480, 680, 570);

        g.lineStyle(1, 0xffffff, 1);
        g.strokeRect(700.5, 400.5, 80, 60);
        g.strokeRect(700, 480, 80, 60);
    }
});

SCENES.push({
    name: 'tiny',
    title: 'Three thousand very small shapes',
    note: 'Circles with a radius from a tenth of a pixel to 3 pixels, thin lines, and small rounded rectangles. Something smaller than a pixel should fade, not disappear or grow.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i, x, y;

        seed = 99;

        for (i = 0; i < 2400; i++)
        {
            g.fillStyle(color(), 1);
            g.fillCircle(between(0, 800), between(0, 400), between(0.1, 3));
        }

        for (i = 0; i < 300; i++)
        {
            x = between(0, 800);
            y = between(400, 500);

            g.lineStyle(between(0.1, 1.2), color(), 1);
            g.lineBetween(x, y, x + between(-30, 30), y + between(-30, 30));
        }

        for (i = 0; i < 300; i++)
        {
            g.fillStyle(color(), 1);
            g.fillRoundedRect(between(0, 790), between(510, 590), between(1, 8), between(1, 6), between(0.2, 1));
        }
    }
});

SCENES.push({
    name: 'huge',
    title: 'Very large shapes, whose edges cross the screen',
    note: 'A filled circle of radius 5000, a stroked circle of radius 3000 and a rounded rectangle 20000 across. The old circles are 100 straight lines, each over 180 pixels long here.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        g.fillStyle(0x2a5d8f, 1);
        g.fillRoundedRect(-479, -18821, 20000, 20000, 3000);

        g.fillStyle(0xffcc00, 1);
        g.fillCircle(400, 5300, 5000);

        g.lineStyle(40, 0xff5577, 1);
        g.strokeCircle(-2600, 300, 3000);

        g.lineStyle(1, 0xffffff, 1);
        g.strokeCircle(3500, 300, 3000);
    }
});

SCENES.push({
    name: 'transforms',
    title: 'Rotation, uneven scale, flips, nested Containers and the canvas transform methods',
    note: 'Top: turned, stretched 3 by 0.5 (the stroke stretches with it), and flipped. Bottom: a turned Graphics inside a stretched and turned Container, which skews it, then translateCanvas, rotateCanvas and scaleCanvas with save and restore.',
    create: function (scene)
    {
        var g1 = scene.add.graphics({ x: 140, y: 130 });

        g1.setRotation(0.4);
        g1.fillStyle(0x55ddff, 1);
        g1.fillRoundedRect(-90, -45, 180, 90, 24);
        g1.lineStyle(4, 0xffffff, 1);
        g1.strokeRoundedRect(-90, -45, 180, 90, 24);
        g1.fillStyle(0xffcc00, 1);
        g1.fillCircle(0, 0, 28);

        var g2 = scene.add.graphics({ x: 410, y: 130 });

        g2.setScale(3, 0.5);
        g2.fillStyle(0xff5577, 1);
        g2.fillCircle(0, 0, 40);
        g2.lineStyle(8, 0xffffff, 1);
        g2.strokeCircle(0, 0, 40);
        g2.lineStyle(4, 0xffcc00, 1);
        g2.lineBetween(-36, -150, 36, 150);

        var g3 = scene.add.graphics({ x: 670, y: 130 });

        g3.setScale(-1, 1.5);
        g3.setRotation(-0.3);
        g3.fillStyle(0x88ff66, 1);
        g3.fillRoundedRect(-70, -40, 140, 80, { tl: 5, tr: 40, bl: 5, br: 5 });
        g3.lineStyle(3, 0xffffff, 1);
        g3.strokeRoundedRect(-70, -40, 140, 80, { tl: 5, tr: 40, bl: 5, br: 5 });

        var g4 = scene.add.graphics();

        g4.setRotation(0.7);
        g4.fillStyle(0xcc88ff, 1);
        g4.fillCircle(0, 0, 50);
        g4.lineStyle(5, 0xffffff, 1);
        g4.strokeCircle(0, 0, 50);
        g4.fillStyle(0xffcc00, 1);
        g4.fillRoundedRect(-30, -20, 60, 40, 10);
        g4.lineStyle(2, 0x000000, 1);
        g4.lineBetween(-60, 0, 60, 0);
        g4.strokeRect(-40, -30, 80, 60);

        var container = scene.add.container(200, 420, [ g4 ]);

        container.setScale(2.2, 0.7);
        container.setRotation(0.5);

        var g5 = scene.add.graphics({ x: 540, y: 420 });

        g5.fillStyle(0xffffff, 1);
        g5.fillCircle(0, 0, 10);
        g5.save();
        g5.translateCanvas(60, 0);
        g5.rotateCanvas(0.5);
        g5.scaleCanvas(2, 1);
        g5.fillStyle(0xff9944, 1);
        g5.fillCircle(0, 0, 30);
        g5.lineStyle(3, 0xffffff, 1);
        g5.strokeRoundedRect(-45, -45, 90, 90, 16);
        g5.save();
        g5.translateCanvas(0, 70);
        g5.scaleCanvas(0.5, 0.5);
        g5.fillStyle(0x55ddff, 1);
        g5.fillRoundedRect(-40, -20, 80, 40, 20);
        g5.restore();
        g5.lineBetween(-45, 0, 45, 0);
        g5.restore();
        g5.lineStyle(2, 0x88ff66, 1);
        g5.strokeCircle(0, 0, 24);
    }
});

SCENES.push({
    name: 'camera-zoom-in',
    title: 'The camera zoomed in 50 times',
    note: 'Shapes a few pixels across, drawn 50 times bigger. The old circles are plainly polygons at this size.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        g.fillStyle(0xffcc00, 1);
        g.fillCircle(97, 98.5, 3);
        g.lineStyle(0.3, 0xffffff, 1);
        g.strokeCircle(103.5, 97.5, 2.2);
        g.fillStyle(0x55ddff, 1);
        g.fillRoundedRect(93, 102, 6, 3, 1);
        g.lineStyle(0.1, 0xff5577, 1);
        g.lineBetween(93, 96, 107, 105);
        g.lineStyle(0.2, 0x88ff66, 1);
        g.strokeRect(100.5, 101, 5, 3.5);
        g.strokeRoundedRect(92.5, 94.5, 4, 2.5, 0.8);

        scene.cameras.main.setZoom(50);
        scene.cameras.main.centerOn(100, 100);
    }
});

SCENES.push({
    name: 'camera-zoom-extreme',
    title: 'The camera zoomed in 1000 times, on the edge of a circle',
    note: 'A circle of radius 100. The camera looks at the point where the old circle has a corner.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        g.fillStyle(0xffcc00, 1);
        g.fillCircle(0, 0, 100);
        g.lineStyle(0.05, 0xff5577, 1);
        g.strokeCircle(0, 0, 100.2);

        scene.cameras.main.setZoom(1000);
        scene.cameras.main.centerOn(100, 0);
    }
});

SCENES.push({
    name: 'camera-zoom-out',
    title: 'The camera zoomed out 50 times',
    note: 'A world 40000 across. Big shapes, and 2500 ordinary ones which are each less than a pixel here. Lines 4 wide are a twelfth of a pixel.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i;

        seed = 7;

        g.fillStyle(0x2a5d8f, 1);
        g.fillRoundedRect(-18000, -13000, 12000, 9000, 2500);
        g.fillStyle(0xffcc00, 1);
        g.fillCircle(6000, -6000, 5000);
        g.lineStyle(300, 0xff5577, 1);
        g.strokeCircle(-9000, 6000, 5000);
        g.lineStyle(60, 0xffffff, 1);
        g.strokeRoundedRect(2000, 2000, 14000, 10000, 3000);

        for (i = 0; i < 2500; i++)
        {
            g.fillStyle(color(), 1);
            g.fillCircle(between(-20000, 20000), between(-15000, 15000), between(5, 60));
        }

        g.lineStyle(4, 0xffffff, 1);

        for (i = 0; i < 40; i++)
        {
            g.lineBetween(-20000, -15000 + i * 750, 20000, -14000 + i * 750);
        }

        scene.cameras.main.setZoom(0.02);
        scene.cameras.main.centerOn(0, 0);
    }
});

SCENES.push({
    name: 'camera-far',
    title: 'The camera a million pixels from the origin, zoomed and turned',
    note: 'The camera is at 1,000,000 by -2,000,000, zoomed 2 times and turned. The top shapes belong to a Graphics placed out there. The bottom ones belong to a Graphics at the origin, with the large numbers in its commands.',
    create: function (scene)
    {
        var ox = 1000000;
        var oy = -2000000;

        var g = scene.add.graphics({ x: ox, y: oy });

        g.fillStyle(0xffcc00, 1);
        g.fillCircle(-80, -60, 40);
        g.lineStyle(3, 0xffffff, 1);
        g.strokeCircle(-80, -60, 40);
        g.fillStyle(0x55ddff, 1);
        g.fillRoundedRect(-10, -100, 130, 80, 20);
        g.lineStyle(2, 0xff5577, 1);
        g.lineBetween(-150, -10, 150, -10);

        var g2 = scene.add.graphics();

        g2.fillStyle(0x88ff66, 1);
        g2.fillCircle(ox - 80, oy + 60, 40);
        g2.lineStyle(3, 0xffffff, 1);
        g2.strokeCircle(ox - 80, oy + 60, 40);
        g2.fillStyle(0xcc88ff, 1);
        g2.fillRoundedRect(ox - 10, oy + 20, 130, 80, 20);
        g2.lineStyle(2, 0xff5577, 1);
        g2.lineBetween(ox - 150, oy + 110, ox + 150, oy + 110);

        scene.cameras.main.setZoom(2);
        scene.cameras.main.setRotation(0.3);
        scene.cameras.main.centerOn(ox, oy);
    }
});

SCENES.push({
    name: 'multi-camera',
    title: 'Four cameras on one scene',
    note: 'Top left: as it is. Top right: zoomed 3 times. Bottom left: zoomed out to 0.3 and turned. Bottom right: scrolled, zoomed 1.5 times, with a background color.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        sampler(g);

        g.fillStyle(0xffffff, 1);
        g.fillCircle(400, 300, 30);
        g.lineStyle(3, 0xff5577, 1);
        g.strokeRoundedRect(300, 230, 200, 140, 30);

        scene.cameras.main.setViewport(0, 0, 400, 300);

        scene.cameras.add(400, 0, 400, 300).setZoom(3).centerOn(120, 90);
        scene.cameras.add(0, 300, 400, 300).setZoom(0.3).setRotation(0.5).centerOn(400, 150);
        scene.cameras.add(400, 300, 400, 300).setZoom(1.5).setScroll(180, 120).setBackgroundColor(0x113322);
    }
});

SCENES.push({
    name: 'render-texture',
    title: 'Drawn to a Render Texture and a Dynamic Texture',
    canvas: false,
    note: 'Top: a Graphics drawn into a Render Texture, shown at its own size, and again 3 times bigger. Bottom: the same Graphics in a Dynamic Texture on an Image which is turned, and the Graphics itself for comparison. A texture has no multisampling, so the old shapes have hard edges in it.',
    create: function (scene)
    {
        var g = scene.make.graphics({}, false);

        g.fillStyle(0xffcc00, 1);
        g.fillCircle(50, 50, 40);
        g.lineStyle(3, 0xffffff, 1);
        g.strokeCircle(50, 50, 40);
        g.fillStyle(0x55ddff, 1);
        g.fillRoundedRect(100, 10, 90, 60, 18);
        g.lineStyle(1, 0xff5577, 1);
        g.lineBetween(10, 100, 190, 118);
        g.lineStyle(2, 0x88ff66, 1);
        g.strokeRoundedRect(105, 80, 80, 34, 10);

        var rt = scene.add.renderTexture(110, 80, 200, 128);

        rt.draw(g, 0, 0);
        rt.render();

        scene.add.image(500, 200, rt.texture).setScale(3);

        var dt = scene.textures.addDynamicTexture('dt', 200, 128);

        dt.draw(g, 0, 0);
        dt.render();

        scene.add.image(130, 480, 'dt').setRotation(0.3);

        var shown = scene.add.graphics({ x: 30, y: 250 });

        shown.fillStyle(0xffcc00, 1);
        shown.fillCircle(50, 50, 40);
        shown.lineStyle(3, 0xffffff, 1);
        shown.strokeCircle(50, 50, 40);
        shown.fillStyle(0x55ddff, 1);
        shown.fillRoundedRect(100, 10, 90, 60, 18);
        shown.lineStyle(1, 0xff5577, 1);
        shown.lineBetween(10, 100, 190, 118);
        shown.lineStyle(2, 0x88ff66, 1);
        shown.strokeRoundedRect(105, 80, 80, 34, 10);
    }
});

SCENES.push({
    name: 'mask',
    title: 'A Graphics used as a mask',
    canvas: false,
    note: 'Left: a picture masked by a Graphics of a circle, a rounded rectangle, a stroked circle and a line. Middle: the same mask, inverted. Right: a picture masked by a Container which holds two Graphics, one of them at 60% alpha. The mask is drawn to a texture, where the old shapes have hard edges.',
    preload: function (scene)
    {
        scene.load.image('pic', '/assets/skies/bigsky.png');
    },
    create: function (scene)
    {
        function makeMask (x, y)
        {
            var m = scene.make.graphics({ x: x, y: y }, false);

            m.fillStyle(0xffffff, 1);
            m.fillCircle(0, -60, 70);
            m.fillRoundedRect(-100, 20, 200, 110, 30);
            m.lineStyle(10, 0xffffff, 1);
            m.strokeCircle(0, 180, 40);
            m.lineBetween(-100, 240, 100, 250);

            return m;
        }

        var a = scene.add.image(135, 300, 'pic').setDisplaySize(250, 580);

        a.enableFilters().filters.external.addMask(makeMask(135, 240));

        var b = scene.add.image(400, 300, 'pic').setDisplaySize(250, 580);

        b.enableFilters().filters.external.addMask(makeMask(400, 240), true);

        var c = scene.add.image(665, 300, 'pic').setDisplaySize(250, 580);

        var mg = scene.make.graphics({}, false);

        mg.fillStyle(0xffffff, 0.6);
        mg.fillRoundedRect(-110, -260, 220, 200, 50);

        var arc = scene.make.graphics({}, false);

        arc.fillStyle(0xffffff, 1);
        arc.fillCircle(0, 100, 100);

        var container = scene.make.container({ x: 665, y: 300 }, false);

        container.add([ mg, arc ]);

        c.enableFilters().filters.external.addMask(container);
    }
});

SCENES.push({
    name: 'stencil',
    title: 'A Graphics used as a Stencil',
    canvas: false,
    note: 'A picture seen through a Stencil made of a Graphics, then one made of an Arc Shape and a rounded Rectangle Shape, then one with the alpha strategy set to a threshold. A stencil has no part-covered pixels, so a smooth edge is dithered or cut.',
    preload: function (scene)
    {
        scene.load.image('pic', '/assets/skies/bigsky.png');
    },
    create: function (scene)
    {
        var g = scene.add.graphics();

        g.fillStyle(0xffffff, 1);
        g.fillCircle(0, -60, 90);
        g.fillRoundedRect(-110, 50, 220, 120, 40);
        g.lineStyle(12, 0xffffff, 1);
        g.lineBetween(-110, 200, 110, 230);

        scene.add.container(140, 280, [
            scene.add.stencil(0, 0, g),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);

        var arc = scene.add.arc(0, -80, 90, 0, 360, false, 0xffffff, 1);
        var rect = scene.add.rectangle(0, 110, 200, 130, 0xffffff, 1).setRounded(40);

        scene.add.container(400, 280, [
            scene.add.stencil(0, 0, [ arc, rect ]),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);

        var g2 = scene.add.graphics();

        g2.fillStyle(0xffffff, 1);
        g2.fillCircle(0, -60, 90);
        g2.fillRoundedRect(-110, 50, 220, 120, 40);
        g2.lineStyle(12, 0xffffff, 1);
        g2.lineBetween(-110, 200, 110, 230);

        scene.add.container(660, 280, [
            scene.add.stencil(0, 0, g2, { stencilAlphaStrategy: 0.5 }),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);
    }
});

SCENES.push({
    name: 'hard-edges',
    title: 'The hardEdges property',
    canvas: false,
    note: 'Top row: a Graphics, turned a little, with smooth edges, then the same with `hardEdges` set. Second row: an Arc, an Ellipse, a rounded Rectangle and a Line Shape, smooth and then hard. Bottom: a picture masked by a Graphics, smooth on the left and with `hardEdges` on the right. The old renderer ignores the property.',
    preload: function (scene)
    {
        scene.load.image('pic', '/assets/skies/bigsky.png');
    },
    create: function (scene)
    {
        function draw (g)
        {
            g.fillStyle(0xffcc00, 1);
            g.fillCircle(0, 0, 50);
            g.lineStyle(6, 0xffffff, 1);
            g.strokeCircle(0, 0, 50);
            g.fillStyle(0x55ddff, 1);
            g.fillRoundedRect(70, -45, 140, 90, 24);
            g.lineStyle(3, 0xff5577, 1);
            g.strokeRoundedRect(70, -45, 140, 90, 24);
            g.lineStyle(2, 0x88ff66, 1);
            g.lineBetween(230, -40, 320, 45);
            g.lineStyle(8, 0xcc88ff, 1);
            g.strokeRect(240, -30, 70, 50);

            return g;
        }

        draw(scene.add.graphics({ x: 70, y: 80 })).setRotation(0.1);
        draw(scene.add.graphics({ x: 460, y: 80, hardEdges: true })).setRotation(0.1);

        function shapes (x, hard)
        {
            var list = [
                scene.add.arc(x, 220, 40, 0, 360, false, 0xffcc00, 1).setStrokeStyle(4, 0xffffff, 1),
                scene.add.ellipse(x + 100, 220, 90, 50, 0xff5577, 1),
                scene.add.rectangle(x + 210, 220, 90, 60, 0x55ddff, 1).setRounded(16).setAngle(12),
                scene.add.line(x + 300, 220, 0, 0, 60, 50, 0xffffff, 1).setLineWidth(3)
            ];

            list.forEach(function (shape) { shape.setHardEdges(hard); });
        }

        shapes(70, false);
        shapes(460, true);

        function makeMask (x, y, hard)
        {
            var m = scene.make.graphics({ x: x, y: y }, false);

            m.fillStyle(0xffffff, 1);
            m.fillCircle(-90, 0, 80);
            m.fillRoundedRect(10, -70, 160, 140, 40);
            m.lineStyle(10, 0xffffff, 1);
            m.lineBetween(-170, 100, 170, 120);
            m.setHardEdges(hard);

            return m;
        }

        var a = scene.add.image(200, 440, 'pic').setDisplaySize(380, 290);

        a.enableFilters().filters.external.addMask(makeMask(200, 420, false));

        var b = scene.add.image(600, 440, 'pic').setDisplaySize(380, 290);

        b.enableFilters().filters.external.addMask(makeMask(600, 420, true));
    }
});

SCENES.push({
    name: 'stencil-strategies',
    title: 'A Stencil with each alpha strategy',
    canvas: false,
    note: 'A picture seen through a Stencil of a circle, a rounded rectangle and a line. Left: the default, `dither`. Middle: `keep`, which writes every pixel a shape is drawn to. Right: `dither` with the fill at 50% alpha, which should let half of the pixels through.',
    preload: function (scene)
    {
        scene.load.image('pic', '/assets/skies/bigsky.png');
    },
    create: function (scene)
    {
        function make (alpha)
        {
            var g = scene.add.graphics();

            g.fillStyle(0xffffff, alpha);
            g.fillCircle(0, -120, 90);
            g.fillRoundedRect(-110, 0, 220, 120, 40);
            g.lineStyle(12, 0xffffff, alpha);
            g.lineBetween(-110, 160, 110, 200);

            return g;
        }

        scene.add.container(140, 300, [
            scene.add.stencil(0, 0, make(1)),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);

        scene.add.container(400, 300, [
            scene.add.stencil(0, 0, make(1), { stencilAlphaStrategy: 'keep' }),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);

        scene.add.container(660, 300, [
            scene.add.stencil(0, 0, make(0.5)),
            scene.add.image(0, 0, 'pic').setDisplaySize(260, 560)
        ]);
    }
});

SCENES.push({
    name: 'alpha-overlap',
    title: 'Alpha, where a stroke meets itself or a fill',
    note: 'Everything is half transparent, over white bars. The old stroked rectangles and rounded rectangles are darker where their pieces overlap. Bottom right: the whole Graphics at alpha 0.5.',
    create: function (scene)
    {
        var bars = scene.add.graphics();

        bars.fillStyle(0xffffff, 1);

        for (var i = 0; i < 20; i++)
        {
            bars.fillRect(i * 40, 0, 20, 600);
        }

        var g = scene.add.graphics();

        g.lineStyle(30, 0x0044cc, 0.5);
        g.strokeRect(50, 50, 200, 130);

        g.lineStyle(30, 0xcc2200, 0.5);
        g.strokeRoundedRect(310, 50, 200, 130, 40);

        g.lineStyle(30, 0x008833, 0.5);
        g.strokeCircle(660, 115, 75);

        g.fillStyle(0xcc2200, 0.5);
        g.fillCircle(120, 330, 80);
        g.lineStyle(24, 0x0044cc, 0.5);
        g.strokeCircle(120, 330, 80);

        g.fillStyle(0x008833, 0.5);
        g.fillRoundedRect(260, 250, 220, 160, 36);
        g.lineStyle(24, 0x000000, 0.5);
        g.strokeRoundedRect(260, 250, 220, 160, 36);

        g.lineStyle(20, 0xcc2200, 0.5);
        g.lineBetween(540, 250, 760, 410);
        g.lineBetween(540, 410, 760, 250);

        g.fillStyle(0x0044cc, 0.5);
        g.fillCircle(100, 510, 60);
        g.fillCircle(170, 510, 60);
        g.fillRoundedRect(260, 460, 160, 100, 30);
        g.fillRoundedRect(340, 480, 160, 100, 30);

        var faded = scene.add.graphics({ x: 560, y: 450 });

        faded.setAlpha(0.5);
        faded.fillStyle(0xcc2200, 1);
        faded.fillCircle(60, 60, 60);
        faded.lineStyle(16, 0x0044cc, 1);
        faded.strokeCircle(60, 60, 60);
        faded.fillStyle(0x008833, 1);
        faded.fillRoundedRect(90, 30, 130, 90, 24);
    },
    backgroundColor: '#888888'
});

SCENES.push({
    name: 'blend-modes',
    title: 'Blend modes',
    canvas: false,
    note: 'The sampler shapes over a picture, in ADD, MULTIPLY and SCREEN.',
    preload: function (scene)
    {
        scene.load.image('pic', '/assets/skies/bigsky.png');
    },
    create: function (scene)
    {
        scene.add.image(400, 300, 'pic').setDisplaySize(800, 600);

        var modes = [ Phaser.BlendModes.ADD, Phaser.BlendModes.MULTIPLY, Phaser.BlendModes.SCREEN ];

        modes.forEach(function (mode, i)
        {
            var g = scene.add.graphics({ x: 10, y: 5 + i * 198 });

            g.setBlendMode(mode);

            sampler(g);
        });
    }
});

SCENES.push({
    name: 'gradients',
    title: 'Gradient fills and gradient lines',
    canvas: false,
    note: 'Red, green, blue and yellow at the four corners. Top row: rectangle, circle, rounded rectangle, star, triangle. Bottom row: stroked circle, rectangle, rounded rectangle and lines, then a fill which fades to nothing. The old renderer gives the colors to each triangle in turn. The new one blends them across the whole shape.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        g.fillGradientStyle(0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 1);
        g.fillRect(20, 30, 130, 180);
        g.fillCircle(240, 120, 80);
        g.fillRoundedRect(340, 30, 150, 180, 40);

        var star = [];

        for (var i = 0; i < 10; i++)
        {
            var r = (i % 2) ? 38 : 90;
            var a = -Math.PI / 2 + i * Math.PI / 5;

            star.push({ x: 600 + Math.cos(a) * r, y: 125 + Math.sin(a) * r });
        }

        g.fillPoints(star, true);
        g.fillTriangle(700, 210, 745, 30, 790, 210);

        g.lineGradientStyle(16, 0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 1);
        g.strokeCircle(100, 380, 70);
        g.strokeRect(210, 310, 130, 140);
        g.strokeRoundedRect(380, 310, 150, 140, 40);
        g.lineBetween(570, 310, 780, 330);
        g.lineBetween(570, 450, 780, 360);

        g.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 1, 1, 0, 0);
        g.fillRoundedRect(20, 490, 370, 90, 30);
        g.fillGradientStyle(0xff5577, 0x55ddff, 0xff5577, 0x55ddff, 1, 0, 1, 0);
        g.fillCircle(500, 535, 45);
        g.fillRect(580, 490, 200, 90);
    }
});

SCENES.push({
    name: 'lighting',
    title: 'Lit shapes',
    canvas: false,
    note: 'A Graphics and three Shapes with lighting on, under two colored lights.',
    create: function (scene)
    {
        var g = scene.add.graphics({ x: 10, y: 20 });

        sampler(g);
        g.setLighting(true);

        var arc = scene.add.arc(150, 420, 110, 0, 360, false, 0xffffff, 1);

        arc.setStrokeStyle(10, 0xaaaaaa, 1);
        arc.setLighting(true);

        var rect = scene.add.rectangle(420, 420, 220, 200, 0xffffff, 1);

        rect.setRounded(40);
        rect.setLighting(true);

        var ellipse = scene.add.ellipse(670, 420, 180, 240, 0xffffff, 1);

        ellipse.setLighting(true);

        scene.lights.enable();
        scene.lights.setAmbientColor(0x303030);
        scene.lights.addLight(260, 330, 380, 0xff8844, 2);
        scene.lights.addLight(620, 250, 380, 0x44aaff, 2);
    }
});

SCENES.push({
    name: 'filters',
    title: 'Filters on a Graphics, and on the camera',
    canvas: false,
    note: 'Top left: blur. Top right: glow. Bottom left: pixelate. Bottom right: no filter. The camera has a vignette, so the whole scene is drawn to a texture first.',
    create: function (scene)
    {
        function make (x, y)
        {
            var g = scene.add.graphics({ x: x, y: y });

            g.fillStyle(0xffcc00, 1);
            g.fillCircle(80, 80, 60);
            g.lineStyle(6, 0xffffff, 1);
            g.strokeCircle(80, 80, 60);
            g.fillStyle(0x55ddff, 1);
            g.fillRoundedRect(170, 20, 180, 120, 30);
            g.lineStyle(2, 0xff5577, 1);
            g.lineBetween(20, 170, 350, 190);

            return g;
        }

        make(20, 40).enableFilters().filters.internal.addBlur(1, 2, 2, 1);
        make(420, 40).enableFilters().filters.external.addGlow(0xff5577, 4, 0, 1, false, 10, 10);
        make(20, 340).enableFilters().filters.internal.addPixelate(3);
        make(420, 340);

        scene.cameras.main.filters.external.addVignette(0.5, 0.5, 0.9, 0.5);
    }
});

SCENES.push({
    name: 'camera-framebuffer',
    title: 'Drawn through a camera which has a filter',
    canvas: false,
    note: 'The camera has a color matrix filter which changes nothing, so everything is drawn to a texture, which has no multisampling. The old shapes lose their smooth edges. The new ones keep them.',
    create: function (scene)
    {
        var g = scene.add.graphics({ x: 10, y: 20 });

        sampler(g);

        var g2 = scene.add.graphics({ x: 400, y: 420 });

        g2.setRotation(0.2);
        sampler(g2);
        g2.setScale(0.5);

        scene.add.arc(120, 420, 90, 0, 360, false, 0xffcc00, 1).setStrokeStyle(3, 0xffffff, 1);
        scene.add.ellipse(300, 420, 110, 200, 0x55ddff, 1).setStrokeStyle(3, 0xffffff, 1).setRotation(0.4);

        scene.cameras.main.filters.internal.addColorMatrix();
    }
});

SCENES.push({
    name: 'pixel-art',
    title: 'With pixelArt set in the game config',
    render: { pixelArt: true },
    note: 'pixelArt turns antialiasing off. The edges of the new shapes are hard, to match.',
    create: function (scene)
    {
        var g = scene.add.graphics({ x: 10, y: 20 });

        sampler(g);

        var g2 = scene.add.graphics({ x: 60, y: 260 });

        g2.setScale(3);

        g2.fillStyle(0xffcc00, 1);
        g2.fillCircle(20, 20, 16);
        g2.lineStyle(1, 0xffffff, 1);
        g2.strokeCircle(60, 20, 16);
        g2.fillStyle(0x55ddff, 1);
        g2.fillRoundedRect(90, 4, 50, 32, 8);
        g2.lineStyle(1, 0xff5577, 1);
        g2.lineBetween(0, 50, 140, 62);
        g2.strokeRect(150, 4, 40, 32);
        g2.strokeRoundedRect(200, 4, 30, 32, 6);

        scene.add.arc(120, 520, 50, 0, 360, false, 0x88ff66, 1);
        scene.add.rectangle(300, 520, 140, 80, 0xcc88ff, 1).setRounded(20);
        scene.add.ellipse(500, 520, 160, 70, 0xff9944, 1);
        scene.add.line(0, 0, 600, 480, 780, 560, 0xffffff, 1).setOrigin(0, 0);
    }
});

SCENES.push({
    name: 'antialias-off',
    title: 'With antialias set to false in the game config',
    render: { antialias: false },
    note: 'antialias: false, without pixelArt. That only changes how textures are scaled. The canvas is still antialiased, so the triangles are smooth, and so are the new shapes.',
    create: function (scene)
    {
        var g = scene.add.graphics({ x: 10, y: 20 });

        sampler(g);

        var g2 = scene.add.graphics({ x: 400, y: 420 });

        g2.setRotation(0.2);
        sampler(g2);
        g2.setScale(0.5);

        scene.add.arc(120, 420, 90, 0, 360, false, 0xffcc00, 1).setStrokeStyle(3, 0xffffff, 1);
    }
});

SCENES.push({
    name: 'antialias-gl-off',
    title: 'With antialiasGL set to false in the game config',
    render: { antialiasGL: false },
    note: 'The canvas is not antialiased, so the triangles have hard edges, and the new shapes have hard edges to match.',
    create: function (scene)
    {
        var g = scene.add.graphics({ x: 10, y: 20 });

        sampler(g);

        var g2 = scene.add.graphics({ x: 400, y: 420 });

        g2.setRotation(0.2);
        sampler(g2);
        g2.setScale(0.5);

        scene.add.arc(120, 420, 90, 0, 360, false, 0xffcc00, 1).setStrokeStyle(3, 0xffffff, 1);
    }
});

SCENES.push({
    name: 'mixed-batch',
    title: 'Shapes and Sprites, one after another',
    note: 'Sprites, Graphics and Shapes at alternating depths, so the batch changes between every one.',
    preload: function (scene)
    {
        scene.load.image('block', '/assets/sprites/128x128.png');
    },
    create: function (scene)
    {
        seed = 4242;

        for (var i = 0; i < 60; i++)
        {
            var x = 60 + (i % 10) * 76;
            var y = 60 + Math.floor(i / 10) * 96;
            var kind = i % 5;

            if (kind === 0)
            {
                scene.add.image(x, y, 'block').setScale(0.6).setDepth(i);
            }
            else if (kind === 1)
            {
                var g = scene.add.graphics({ x: x, y: y }).setDepth(i);

                g.fillStyle(color(), 1);
                g.fillCircle(0, 0, 44);
                g.lineStyle(4, 0x000000, 1);
                g.strokeCircle(0, 0, 44);
                g.fillStyle(0xffffff, 1);
                g.fillRect(-20, -6, 40, 12);
            }
            else if (kind === 2)
            {
                scene.add.arc(x, y, 44, 0, 360, false, color(), 0.8).setStrokeStyle(3, 0xffffff, 1).setDepth(i);
            }
            else if (kind === 3)
            {
                scene.add.rectangle(x, y, 90, 70, color(), 0.8).setRounded(18).setStrokeStyle(3, 0x000000, 1).setDepth(i);
            }
            else
            {
                scene.add.star(x, y, 5, 20, 46, color(), 0.9).setDepth(i);
            }
        }
    }
});

SCENES.push({
    name: 'shapes',
    title: 'The Shape Game Objects',
    note: 'Row 1: Arc as a circle, with a stroke, a part circle, a pie slice, a small one scaled 6 times. Row 2: Ellipses, flat, tall, stroked thickly, turned. Row 3: Rectangles, plain, stroked, rounded, rounded and stroked, turned. Row 4: Lines 1, 4 and 10 wide, one which tapers, then Star, Polygon, Triangle and Curve, which are still triangles.',
    create: function (scene)
    {
        scene.add.arc(70, 80, 55, 0, 360, false, 0xffcc00, 1);
        scene.add.arc(200, 80, 55, 0, 360, false, 0xffcc00, 1).setStrokeStyle(6, 0xffffff, 1);
        scene.add.arc(330, 80, 55, 30, 290, false, 0xff5577, 1).setStrokeStyle(3, 0xffffff, 1);
        scene.add.arc(460, 80, 55, 300, 60, true, 0x55ddff, 1);
        scene.add.arc(590, 80, 55, 0, 360, true, 0x88ff66, 0.6).setStrokeStyle(10, 0xffffff, 0.6);
        scene.add.arc(720, 80, 9, 0, 360, false, 0xcc88ff, 1).setStrokeStyle(1, 0xffffff, 1).setScale(6);

        scene.add.ellipse(90, 220, 160, 60, 0xffcc00, 1);
        scene.add.ellipse(230, 220, 50, 130, 0xff5577, 1);
        scene.add.ellipse(380, 220, 170, 90, 0x55ddff, 1).setStrokeStyle(16, 0xffffff, 0.7);
        scene.add.ellipse(560, 220, 170, 50, 0x88ff66, 1).setStrokeStyle(2, 0xffffff, 1).setRotation(0.6);
        scene.add.ellipse(710, 220, 100, 100, 0xcc88ff, 1).setStrokeStyle(4, 0xffffff, 1);

        scene.add.rectangle(80, 370, 120, 90, 0xffcc00, 1);
        scene.add.rectangle(230, 370, 120, 90, 0xff5577, 1).setStrokeStyle(8, 0xffffff, 0.7);
        scene.add.rectangle(380, 370, 120, 90, 0x55ddff, 1).setRounded(24);
        scene.add.rectangle(530, 370, 120, 90, 0x88ff66, 1).setRounded(24).setStrokeStyle(4, 0xffffff, 1);
        scene.add.rectangle(690, 370, 120, 70).setStrokeStyle(2, 0xffffff, 1).setRotation(0.4);

        scene.add.line(0, 0, 20, 470, 180, 500, 0xffffff, 1).setOrigin(0, 0);
        scene.add.line(0, 0, 20, 500, 180, 530, 0xffcc00, 1).setOrigin(0, 0).setLineWidth(4);
        scene.add.line(0, 0, 20, 540, 180, 570, 0xff5577, 1).setOrigin(0, 0).setLineWidth(10);
        scene.add.line(0, 0, 200, 480, 330, 570, 0x55ddff, 1).setOrigin(0, 0).setLineWidth(2, 14);

        scene.add.star(410, 525, 5, 22, 50, 0xffcc00, 1).setStrokeStyle(2, 0xffffff, 1);
        scene.add.polygon(520, 525, [ 0, 40, 40, 0, 90, 20, 80, 80, 20, 90 ], 0x88ff66, 1).setStrokeStyle(2, 0xffffff, 1);
        scene.add.triangle(630, 525, 0, 90, 45, 0, 90, 90, 0xcc88ff, 1).setStrokeStyle(2, 0xffffff, 1);

        var curve = new Phaser.Curves.Spline([ 0, 60, 30, 0, 60, 80, 90, 10, 120, 60 ]);

        scene.add.curve(730, 525, curve).setStrokeStyle(3, 0xff9944, 1);
    }
});

SCENES.push({
    name: 'path-semantics',
    title: 'Paths which begin as a shape and go on',
    note: 'These must look the same old and new, except for the smoothing. Row 1: an arc filled then stroked; a full arc then a line to the middle; a full arc with closePath; two arcs in one path; a slice; a part arc. Row 2: fillRoundedRect then strokePath; strokeRoundedRect then fillPath; strokeRect then lineTo and strokePath; a circle whose line style changes before the stroke; a full arc drawn anticlockwise; an arc from 1 to 1 plus two pi.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var TAU = Math.PI * 2;

        g.fillStyle(0xffcc00, 1);
        g.lineStyle(4, 0xffffff, 1);

        g.beginPath();
        g.arc(70, 90, 50, 0, TAU);
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(200, 90, 50, 0, TAU);
        g.lineTo(200, 90);
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(330, 90, 50, 0, TAU);
        g.closePath();
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(440, 90, 40, 0, TAU);
        g.arc(500, 90, 40, 0, TAU);
        g.fillPath();
        g.strokePath();

        g.slice(610, 90, 50, 0.4, 5.2, false);
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(730, 90, 50, 0.5, 4.5);
        g.strokePath();

        g.fillStyle(0x55ddff, 1);
        g.lineStyle(4, 0xff5577, 1);

        g.fillRoundedRect(20, 190, 110, 90, 24);
        g.strokePath();

        g.strokeRoundedRect(150, 190, 110, 90, 24);
        g.fillPath();

        g.strokeRect(290, 190, 100, 90);
        g.lineTo(340, 330);
        g.strokePath();

        g.beginPath();
        g.arc(470, 235, 45, 0, TAU);
        g.fillPath();
        g.lineStyle(12, 0x88ff66, 1);
        g.strokePath();

        g.lineStyle(4, 0xffffff, 1);
        g.beginPath();
        g.arc(590, 235, 45, 0, TAU, true);
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(710, 235, 45, 1, 1 + TAU);
        g.fillPath();
        g.strokePath();

        //  Without beginPath, after a clear.
        var g2 = scene.add.graphics({ x: 0, y: 330 });

        g2.fillStyle(0xcc88ff, 1);
        g2.lineStyle(3, 0xffffff, 1);
        g2.arc(70, 90, 50, 0, TAU);
        g2.fillPath();
        g2.strokePath();

        //  A circle, then a move and another line in the same path.
        g2.beginPath();
        g2.arc(200, 90, 50, 0, TAU);
        g2.moveTo(280, 40);
        g2.lineTo(330, 140);
        g2.lineTo(380, 40);
        g2.strokePath();

        //  Styles set between the commands of fillCircle and strokeCircle.
        g2.fillStyle(0xff9944, 0.5);
        g2.fillCircle(470, 90, 50);
        g2.fillCircle(500, 90, 50);
        g2.lineStyle(1, 0xffffff, 1);
        g2.strokeCircle(470, 90, 50);
        g2.lineStyle(8, 0xffffff, 0.5);
        g2.strokeCircle(500, 90, 50);

        //  A line whose width changes half way along is still triangles.
        g2.lineStyle(2, 0x88ff66, 1);
        g2.beginPath();
        g2.moveTo(600, 40);
        g2.lineStyle(20, 0x88ff66, 1);
        g2.lineTo(760, 140);
        g2.strokePath();

        //  A zero radius, a negative radius, a zero size.
        g2.lineStyle(2, 0xffffff, 1);
        g2.fillStyle(0xffffff, 1);
        g2.fillCircle(600, 200, 0);
        g2.strokeCircle(640, 200, 0);
        g2.fillRoundedRect(680, 190, 0, 20, 5);
        g2.strokeRect(720, 190, 0, 20);
        g2.lineBetween(750, 200, 750, 200);
        g2.fillRoundedRect(30, 180, 200, 50, 25);
        g2.strokeRoundedRect(260, 180, 200, 50, 25);
    }
});

SCENES.push({
    name: 'batch-limit',
    title: 'Nine thousand circles in one Graphics',
    frames: 3,
    note: 'More shapes than one batch holds, so the batch is drawn part way through. Nothing should be missing or out of order: the big circles are drawn last and must be on top.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i;

        seed = 2024;

        for (i = 0; i < 9000; i++)
        {
            g.fillStyle(color(), 1);
            g.fillCircle(between(0, 800), between(0, 600), between(2, 5));
        }

        for (i = 0; i < 6; i++)
        {
            g.fillStyle(0x000000, 1);
            g.fillCircle(100 + i * 120, 300, 50);
            g.lineStyle(4, 0xffffff, 1);
            g.strokeCircle(100 + i * 120, 300, 50);
        }
    }
});

SCENES.push({
    name: 'scroll-factor-and-alpha',
    title: 'Scroll factor, Container alpha, depth and visibility',
    note: 'The camera is scrolled. One Graphics ignores the scroll. A Container at alpha 0.5 holds a Graphics and an Arc. A Graphics which is not visible, and one which has been cleared, draw nothing.',
    create: function (scene)
    {
        scene.cameras.main.setScroll(300, 200);

        var g = scene.add.graphics({ x: 300, y: 200 });

        sampler(g);

        var hud = scene.add.graphics({ x: 20, y: 240 });

        hud.setScrollFactor(0);
        hud.fillStyle(0x000000, 0.6);
        hud.fillRoundedRect(0, 0, 300, 80, 16);
        hud.lineStyle(2, 0xffffff, 1);
        hud.strokeRoundedRect(0, 0, 300, 80, 16);
        hud.fillStyle(0x88ff66, 1);
        hud.fillRoundedRect(12, 28, 180, 24, 12);

        var inner = scene.add.graphics();

        inner.fillStyle(0xff5577, 1);
        inner.fillCircle(0, 0, 70);
        inner.lineStyle(10, 0xffffff, 1);
        inner.strokeCircle(0, 0, 70);

        var arc = scene.add.arc(110, 0, 60, 0, 360, false, 0x55ddff, 1);

        scene.add.container(760, 620, [ inner, arc ]).setAlpha(0.5);

        var hidden = scene.add.graphics();

        hidden.fillStyle(0xffffff, 1);
        hidden.fillCircle(700, 500, 200);
        hidden.setVisible(false);

        var cleared = scene.add.graphics();

        cleared.fillStyle(0xffffff, 1);
        cleared.fillCircle(700, 500, 200);
        cleared.clear();
    }
});

SCENES.push({
    name: 'arcs',
    title: 'Graphics arcs, stroked',
    note: 'Rows of arcs which turn through 5, 30, 90, 180, 270, 330 and 355 degrees, drawn with `beginPath`, `arc` and `strokePath`. The line widths are 1, 3, 10 and 28. The bottom row turns anticlockwise, and its last three are see-through. The old renderer draws each arc as up to 100 straight pieces.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var sweeps = [ 5, 30, 90, 180, 270, 330, 355 ];
        var widths = [ 1, 3, 10, 28 ];
        var colors = [ 0xffffff, 0xffcc00, 0x55ddff, 0xff5577 ];

        widths.forEach(function (width, row)
        {
            sweeps.forEach(function (sweep, i)
            {
                g.lineStyle(width, colors[row], 1);
                g.beginPath();
                g.arc(60 + i * 112, 62 + row * 118, 42, -2.2, -2.2 + sweep * Math.PI / 180);
                g.strokePath();
            });
        });

        sweeps.forEach(function (sweep, i)
        {
            g.lineStyle(14, 0x88ff66, (i > 3) ? 0.5 : 1);
            g.beginPath();
            g.arc(60 + i * 112, 536, 42, 1, 1 - sweep * Math.PI / 180, true);
            g.strokePath();
        });
    }
});

SCENES.push({
    name: 'slices',
    title: 'Graphics slices, filled',
    note: 'Top row: `slice` and `fillPath`, turning through 2, 10, 45, 90, 180, 270, 350 and 358 degrees. Second row: the same anticlockwise, the Pacman way. Third row: a pie chart, a pie chart with a gradient, a see-through pie whose slices do not overlap, and a slice which is filled and then stroked. Bottom row: slices made with `moveTo`, `arc` and `fillPath`, and with `arc`, `lineTo` the center and `fillPath`, then two under a turned and squashed Graphics.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var sweeps = [ 2, 10, 45, 90, 180, 270, 350, 358 ];
        var rad = Math.PI / 180;

        sweeps.forEach(function (sweep, i)
        {
            g.fillStyle(0xffcc00, 1);
            g.slice(54 + i * 98, 60, 44, -0.4, -0.4 + sweep * rad);
            g.fillPath();

            g.fillStyle(0x55ddff, 1);
            g.slice(54 + i * 98, 170, 44, 0.5, 0.5 + sweep * rad, true);
            g.fillPath();
        });

        var parts = [ 0.35, 0.25, 0.2, 0.12, 0.08 ];
        var colors = [ 0xff5577, 0xffcc00, 0x88ff66, 0x55ddff, 0xcc88ff ];

        function pie (x, y, radius, alpha, gradient)
        {
            var angle = -Math.PI / 2;

            parts.forEach(function (part, i)
            {
                if (gradient)
                {
                    g.fillGradientStyle(colors[i], colors[i], 0x222222, 0x222222, alpha);
                }
                else
                {
                    g.fillStyle(colors[i], alpha);
                }

                g.slice(x, y, radius, angle, angle + part * Math.PI * 2);
                g.fillPath();

                angle += part * Math.PI * 2;
            });
        }

        pie(100, 330, 80, 1, false);
        pie(290, 330, 80, 1, true);
        pie(480, 330, 80, 0.5, false);

        g.fillStyle(0xff9944, 1);
        g.lineStyle(6, 0xffffff, 1);
        g.slice(680, 330, 80, 0.5, 5.5);
        g.fillPath();
        g.strokePath();

        g.fillStyle(0x88ff66, 1);
        g.beginPath();
        g.moveTo(80, 510);
        g.arc(80, 510, 60, -2.6, 0.4);
        g.fillPath();

        g.fillStyle(0xcc88ff, 1);
        g.beginPath();
        g.arc(240, 510, 60, -1, 2.4);
        g.lineTo(240, 510);
        g.closePath();
        g.fillPath();

        var turned = scene.add.graphics({ x: 520, y: 510 });

        turned.setRotation(0.5).setScale(1.6, 0.7);
        turned.fillStyle(0xff5577, 1);
        turned.slice(0, 0, 60, 0.4, 5.6);
        turned.fillPath();
        turned.fillStyle(0xffffff, 1);
        turned.slice(110, 0, 40, 3.4, 2.9);
        turned.fillPath();
    }
});

SCENES.push({
    name: 'arc-fills',
    title: 'Graphics arcs: filled, closed, joined and overshot',
    note: 'Top row: `arc` and `fillPath` with no line to the center, which fills as far as a straight line between the ends of the arc, turning through 20, 90, 180, 270 and 340 degrees, then the same filled and stroked. Second row: arcs which are closed and then stroked, and slices which are stroked: these keep their straight lines, so they are triangles in both. Third row: paths which carry on after an arc, two arcs in one path, an arc with an overshoot, and an arc drawn after `closePath`. Bottom row: a ring of progress, 60 thin arcs, and arcs with a line gradient.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var rad = Math.PI / 180;

        [ 20, 90, 180, 270, 340 ].forEach(function (sweep, i)
        {
            g.fillStyle(0x55ddff, 1);
            g.beginPath();
            g.arc(60 + i * 110, 70, 46, 0.3, 0.3 + sweep * rad);
            g.fillPath();
        });

        g.fillStyle(0xffcc00, 1);
        g.lineStyle(5, 0xffffff, 1);
        g.beginPath();
        g.arc(620, 70, 46, 2, 5.5);
        g.fillPath();
        g.strokePath();

        g.beginPath();
        g.arc(730, 70, 46, 5.5, 2, true);
        g.fillPath();
        g.strokePath();

        [ 60, 150, 300 ].forEach(function (sweep, i)
        {
            g.lineStyle(6, 0xff5577, 1);
            g.beginPath();
            g.arc(60 + i * 110, 200, 46, -1, -1 + sweep * rad);
            g.closePath();
            g.strokePath();

            g.lineStyle(6, 0x88ff66, 1);
            g.slice(400 + i * 120, 200, 46, -1, -1 + sweep * rad);
            g.strokePath();
        });

        //  A path which carries on after an arc.
        g.lineStyle(5, 0xffffff, 1);
        g.beginPath();
        g.arc(60, 340, 40, Math.PI, 0);
        g.lineTo(160, 340);
        g.lineTo(160, 380);
        g.strokePath();

        //  Two arcs in one path.
        g.fillStyle(0xcc88ff, 1);
        g.beginPath();
        g.arc(250, 340, 40, Math.PI, 0);
        g.arc(250, 340, 20, 0, Math.PI, true);
        g.closePath();
        g.fillPath();

        //  An arc which begins somewhere else.
        g.fillStyle(0xff9944, 1);
        g.beginPath();
        g.moveTo(340, 380);
        g.arc(400, 340, 40, Math.PI, 0);
        g.closePath();
        g.fillPath();

        //  An arc with an overshoot.
        g.lineStyle(12, 0x55ddff, 1);
        g.beginPath();
        g.arc(520, 340, 40, 0, 4, false, 0.04);
        g.strokePath();

        //  A line to somewhere other than the center.
        g.fillStyle(0x88ff66, 1);
        g.beginPath();
        g.arc(640, 340, 40, 0, 2);
        g.lineTo(640, 330);
        g.closePath();
        g.fillPath();

        //  The path is closed before the arc is drawn.
        g.lineStyle(5, 0xffcc00, 1);
        g.beginPath();
        g.moveTo(740, 340);
        g.closePath();
        g.arc(740, 340, 40, 0, 2);
        g.strokePath();

        //  A ring of progress.
        g.lineStyle(16, 0x2a3144, 1);
        g.strokeCircle(90, 500, 60);
        g.lineStyle(16, 0x3ddc84, 1);
        g.beginPath();
        g.arc(90, 500, 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.72);
        g.strokePath();

        //  60 thin arcs.
        for (var i = 0; i < 60; i++)
        {
            g.lineStyle(1 + (i % 3), [ 0xffffff, 0xffcc00, 0xff5577 ][i % 3], 1);
            g.beginPath();
            g.arc(290, 500, 8 + i * 1.3, i * 0.31, i * 0.31 + 1 + (i % 7) * 0.5);
            g.strokePath();
        }

        //  A line gradient.
        g.lineGradientStyle(18, 0xff5577, 0xffcc00, 0x55ddff, 0x88ff66, 1);
        g.beginPath();
        g.arc(500, 500, 60, 2.4, 0.7);
        g.strokePath();

        //  A line wider than the arc is round.
        g.lineStyle(60, 0xcc88ff, 0.7);
        g.beginPath();
        g.arc(690, 500, 24, 3.6, 5.9);
        g.strokePath();
    }
});

SCENES.push({
    name: 'arc-shapes',
    title: 'Arc Shapes which are part of a circle',
    note: 'Top row: Arc Shapes which turn through 3, 45, 120, 180, 250 and 357 degrees, filled. Second row: the same, filled and stroked, with the path closed, which is the default. Third row: stroked only, with `closePath` off, so only the arc is drawn. Bottom row: anticlockwise, see-through, scaled and turned, with an origin, with `hardEdges`, and one with `iterations` set to draw a polygon.',
    create: function (scene)
    {
        var sweeps = [ 3, 45, 120, 180, 250, 357 ];

        sweeps.forEach(function (sweep, i)
        {
            scene.add.arc(70 + i * 130, 70, 50, 200, 200 + sweep, false, 0xffcc00, 1);

            scene.add.arc(70 + i * 130, 200, 50, 200, 200 + sweep, false, 0x55ddff, 1).setStrokeStyle(4, 0xffffff, 1);

            var open = scene.add.arc(70 + i * 130, 330, 50, 200, 200 + sweep);

            open.setStrokeStyle(8, 0xff5577, 1);
            open.setClosePath(false);
        });

        scene.add.arc(70, 480, 50, 30, 300, true, 0x88ff66, 1);
        scene.add.arc(200, 480, 50, -90, 120, false, 0xffffff, 0.4);
        scene.add.arc(230, 480, 50, 90, 300, false, 0xff5577, 0.4);
        scene.add.arc(360, 480, 50, -60, 200, false, 0xcc88ff, 1).setScale(1.4, 0.6).setAngle(30);
        scene.add.arc(470, 480, 50, 0, 200, false, 0xff9944, 1).setOrigin(0, 0);
        scene.add.arc(620, 480, 50, 10, 250, false, 0x55ddff, 1).setHardEdges();
        scene.add.arc(730, 480, 50, 0, 250, false, 0xffcc00, 1).setIterations(0.1);
    }
});

SCENES.push({
    name: 'graphics-ellipses',
    title: 'Graphics ellipses',
    note: 'Top row: `fillEllipse` from 1 pixel to 150 wide. Second row: `strokeEllipse` with lines 1, 2, 5, 12 and 30 wide, then one at 50% alpha, and one with a line gradient. Third row: `smoothness` of 6, 12 and 31, which are polygons in both, then 32, 33, 45 and 200, which are ellipses. Fourth row: an ellipse as wide as it is tall, a fill gradient, `fillEllipseShape`, an ellipse filled and then stroked, one whose path is added to, and `fillPoints` with the points of an ellipse and the path closed. Bottom: a Graphics which is turned and squashed, and very thin ellipses.',
    create: function (scene)
    {
        var g = scene.add.graphics();

        [ 1, 3, 8, 20, 50, 90, 150 ].forEach(function (width, i)
        {
            g.fillStyle(0xffcc00, 1);
            g.fillEllipse(20 + i * 30 + width * 1.9, 60, width, Math.max(0.6, width * 0.55));
        });

        [ 1, 2, 5, 12, 30 ].forEach(function (line, i)
        {
            g.lineStyle(line, 0x55ddff, 1);
            g.strokeEllipse(60 + i * 112, 170, 90, 56);
        });

        g.lineStyle(14, 0xffffff, 0.5);
        g.strokeEllipse(620, 170, 90, 56);

        g.lineGradientStyle(10, 0xff5577, 0xffcc00, 0x55ddff, 0x88ff66, 1);
        g.strokeEllipse(732, 170, 90, 56);

        [ 6, 12, 31, 32, 33, 45, 200 ].forEach(function (smoothness, i)
        {
            g.fillStyle(0xff5577, 1);
            g.fillEllipse(60 + i * 112, 280, 96, 60, smoothness);
            g.lineStyle(2, 0xffffff, 1);
            g.strokeEllipse(60 + i * 112, 280, 96, 60, smoothness);
        });

        g.fillStyle(0x88ff66, 1);
        g.fillEllipse(60, 390, 80, 80);

        g.fillGradientStyle(0xff5577, 0xffcc00, 0x55ddff, 0x88ff66, 1);
        g.fillEllipse(180, 390, 110, 70);

        g.fillStyle(0xcc88ff, 1);
        g.fillEllipseShape(new Phaser.Geom.Ellipse(300, 390, 70, 90));

        g.fillStyle(0xff9944, 1);
        g.lineStyle(5, 0xffffff, 1);
        g.fillEllipse(410, 390, 100, 60);
        g.strokeEllipse(410, 390, 100, 60);

        //  An ellipse whose path is added to.
        var points = new Phaser.Geom.Ellipse(540, 390, 100, 60).getPoints(32);

        g.fillStyle(0x55ddff, 1);
        g.beginPath();
        g.moveTo(points[0].x, points[0].y);

        for (var i = 1; i < points.length; i++)
        {
            g.lineTo(points[i].x, points[i].y);
        }

        g.lineTo(points[0].x, points[0].y);
        g.lineTo(600, 350);
        g.lineTo(620, 430);
        g.fillPath();

        g.lineStyle(4, 0xffcc00, 1);
        g.strokePoints(new Phaser.Geom.Ellipse(700, 390, 110, 60).getPoints(40), true, true);

        var turned = scene.add.graphics({ x: 150, y: 520 });

        turned.setRotation(-0.35).setScale(1.5, 0.8);
        turned.fillStyle(0xffffff, 1);
        turned.fillEllipse(0, 0, 160, 60);
        turned.lineStyle(6, 0xff5577, 1);
        turned.strokeEllipse(0, 0, 160, 60);

        g.fillStyle(0x88ff66, 1);
        g.fillEllipse(420, 500, 240, 3);
        g.fillEllipse(420, 520, 240, 1);
        g.fillEllipse(420, 540, 240, 0.4);
        g.fillEllipse(580, 520, 2, 80);
        g.lineStyle(1, 0xffcc00, 1);
        g.strokeEllipse(690, 520, 160, 10);
        g.strokeEllipse(690, 520, 10, 100);
    }
});

SCENES.push({
    name: 'stroke-joins',
    title: 'Stroked paths: the joins',
    note: 'Top row: a path which turns through 20, 45, 90, 135, 160 and 172 degrees, 14 pixels wide. The last is past the miter limit, so its point is cut off. Second row: the same turns at 4 pixels wide, then `strokeTriangle`, a closed path, and a star. Third row: zigzags you can see through, 20 and 8 pixels wide, over a white bar. Bottom row: lines 2, 1 and 0.5 pixels wide, and a path with a line gradient.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var rad = Math.PI / 180;

        function elbow (x, y, turn, width, arm)
        {
            var half = (180 - turn) * rad / 2;

            g.lineStyle(width, 0xffffff, 1);
            g.beginPath();
            g.moveTo(x - Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.lineTo(x, y);
            g.lineTo(x + Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.strokePath();
        }

        [ 20, 45, 90, 135, 160, 172 ].forEach(function (turn, i)
        {
            elbow(70 + i * 130, 50, turn, 14, 70);
            elbow(40 + i * 62, 170, turn, 4, 50);
        });

        g.lineStyle(8, 0xffcc00, 1);
        g.strokeTriangle(430, 230, 470, 150, 520, 235);

        g.lineStyle(6, 0x55ddff, 1);
        g.beginPath();
        g.moveTo(550, 160);
        g.lineTo(630, 150);
        g.lineTo(650, 200);
        g.lineTo(600, 240);
        g.lineTo(560, 220);
        g.closePath();
        g.strokePath();

        var star = [];

        for (var i = 0; i < 10; i++)
        {
            var r = (i % 2) ? 20 : 48;
            var a = i * 36 * rad - Math.PI / 2;

            star.push({ x: 730 + Math.cos(a) * r, y: 195 + Math.sin(a) * r });
        }

        g.lineStyle(5, 0xff5577, 1);
        g.strokePoints(star, true, true);

        g.fillStyle(0xffffff, 1);
        g.fillRect(20, 330, 760, 30);

        g.lineStyle(20, 0xff5577, 0.5);
        g.beginPath();
        g.moveTo(30, 300);

        for (i = 1; i < 9; i++)
        {
            g.lineTo(30 + i * 45, (i % 2) ? 390 : 300);
        }

        g.strokePath();

        g.lineStyle(8, 0x3355ff, 0.5);
        g.beginPath();
        g.moveTo(430, 300);

        for (i = 1; i < 18; i++)
        {
            g.lineTo(430 + i * 20, (i % 2) ? 390 : 300);
        }

        g.strokePath();

        [ 2, 1, 0.5 ].forEach(function (width, n)
        {
            g.lineStyle(width, 0xffffff, 1);
            g.beginPath();
            g.moveTo(30 + n * 150, 560);
            g.lineTo(60 + n * 150, 450);
            g.lineTo(90 + n * 150, 560);
            g.lineTo(130 + n * 150, 470);
            g.lineTo(150 + n * 150, 540);
            g.strokePath();
        });

        g.lineGradientStyle(12, 0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 1);
        g.beginPath();
        g.moveTo(500, 560);
        g.lineTo(540, 450);
        g.lineTo(600, 550);
        g.lineTo(670, 450);
        g.lineTo(770, 560);
        g.strokePath();
    }
});

SCENES.push({
    name: 'stroke-curves',
    title: 'Stroked paths: curves',
    note: 'Curves are paths of many short lines. Top: a spline 3 pixels wide, and one 24 pixels wide which you can see through, over a white bar. Middle: a spiral, a curve which is tighter than the line is wide, and a flower. Bottom: the outline of a slice, an arc which has been closed, a path which carries on after an arc, and a rounded shape made of four arcs.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i, a;

        var spline = new Phaser.Curves.Spline([ 30, 100, 130, 20, 220, 150, 330, 40, 400, 120 ]);

        g.lineStyle(3, 0xffcc00, 1);
        spline.draw(g, 64);

        g.fillStyle(0xffffff, 1);
        g.fillRect(430, 70, 350, 30);

        var wide = new Phaser.Curves.Spline([ 440, 130, 520, 20, 600, 150, 690, 30, 770, 120 ]);

        g.lineStyle(24, 0xff5577, 0.5);
        wide.draw(g, 64);

        g.lineStyle(6, 0x55ddff, 1);
        g.beginPath();

        for (i = 0; i <= 200; i++)
        {
            a = i * 0.12;

            var sx = 120 + Math.cos(a) * i * 0.45;
            var sy = 290 + Math.sin(a) * i * 0.45;

            if (i === 0) { g.moveTo(sx, sy); }
            else { g.lineTo(sx, sy); }
        }

        g.strokePath();

        //  A turn of 12 pixels radius, drawn 30 pixels wide.
        g.lineStyle(30, 0x88ff66, 0.6);
        g.beginPath();
        g.moveTo(280, 220);
        g.lineTo(360, 220);

        for (i = 1; i <= 16; i++)
        {
            a = -Math.PI / 2 + i / 16 * Math.PI;
            g.lineTo(360 + Math.cos(a) * 12, 232 + Math.sin(a) * 12);
        }

        g.lineTo(280, 244);
        g.strokePath();

        g.lineStyle(30, 0x88ff66, 1);
        g.beginPath();
        g.arc(330, 330, 12, 0, 5);
        g.strokePath();

        g.lineStyle(4, 0xcc88ff, 1);
        g.beginPath();

        for (i = 0; i <= 240; i++)
        {
            a = i / 240 * Math.PI * 2;

            var fr = 70 + Math.cos(a * 7) * 30;
            var fx = 560 + Math.cos(a) * fr;
            var fy = 290 + Math.sin(a) * fr;

            if (i === 0) { g.moveTo(fx, fy); }
            else { g.lineTo(fx, fy); }
        }

        g.closePath();
        g.strokePath();

        g.lineStyle(2, 0xffffff, 0.5);
        g.strokeCircle(710, 290, 60);
        new Phaser.Curves.Ellipse(710, 290, 60, 30, 0, 360, false, 30).draw(g, 48);

        g.lineStyle(8, 0xffcc00, 1);
        g.slice(90, 500, 70, -0.6, 0.9);
        g.strokePath();

        g.lineStyle(8, 0xff5577, 0.6);
        g.slice(230, 500, 70, 2.2, 0.6);
        g.strokePath();

        g.lineStyle(10, 0x55ddff, 1);
        g.beginPath();
        g.arc(400, 500, 60, 3.6, 5.9);
        g.closePath();
        g.strokePath();

        g.lineStyle(6, 0xffffff, 1);
        g.beginPath();
        g.arc(520, 500, 40, Math.PI, 0);
        g.lineTo(600, 500);
        g.lineTo(600, 560);
        g.strokePath();

        g.lineStyle(12, 0x88ff66, 0.7);
        g.beginPath();
        g.arc(670, 470, 20, Math.PI, Math.PI * 1.5);
        g.arc(740, 470, 20, Math.PI * 1.5, 0);
        g.arc(740, 540, 20, 0, Math.PI * 0.5);
        g.arc(670, 540, 20, Math.PI * 0.5, Math.PI);
        g.closePath();
        g.strokePath();
    }
});

SCENES.push({
    name: 'stroke-shapes',
    title: 'Stroked paths: Shapes, and paths which are turned and stretched',
    note: 'Top row: Star, Polygon, Triangle, an Arc with its straight line, and a Curve, all Shape Game Objects. Middle row: a Star which is turned and stretched, a Graphics path stretched to three times its width, and the same path with hard edges. Bottom row: a path in a camera which is zoomed and turned, and a Polygon with a scale of -1.',
    create: function (scene)
    {
        scene.add.star(80, 90, 5, 28, 64, 0x224466).setStrokeStyle(6, 0xffffff);
        scene.add.polygon(230, 90, [ 0, 40, 40, 0, 110, 20, 120, 90, 50, 120 ], 0x664422).setStrokeStyle(8, 0xffcc00);
        scene.add.triangle(380, 90, 0, 120, 60, 0, 120, 120, 0x226644).setStrokeStyle(10, 0x88ff66, 0.6);
        scene.add.arc(530, 90, 60, 20, 250, false, 0x442266).setStrokeStyle(6, 0xcc88ff);
        scene.add.curve(680, 90, new Phaser.Curves.Spline([ 0, 60, 40, 0, 80, 120, 120, 20, 160, 80 ])).setStrokeStyle(5, 0x55ddff);

        scene.add.star(110, 300, 7, 20, 50, 0x224466).setStrokeStyle(8, 0xff5577, 0.7).setScale(2, 0.8).setRotation(0.4);

        function zig (target)
        {
            target.lineStyle(10, 0xffffff, 0.6);
            target.beginPath();
            target.moveTo(0, 0);
            target.lineTo(20, 80);
            target.lineTo(40, 10);
            target.lineTo(60, 80);
            target.lineTo(80, 0);
            target.strokePath();
        }

        var stretched = scene.add.graphics({ x: 250, y: 250 });

        stretched.setScale(3, 1);
        zig(stretched);

        var hard = scene.add.graphics({ x: 530, y: 250 });

        hard.setScale(3, 1);
        hard.setHardEdges(true);
        zig(hard);

        var inCamera = scene.add.graphics({ x: 2000, y: 2000 });

        inCamera.lineStyle(6, 0xffcc00, 1);
        inCamera.strokeTriangle(-40, 30, 0, -40, 40, 30);
        zig(inCamera);

        scene.cameras.add(20, 400, 360, 180).setZoom(2.5).setRotation(0.3).centerOn(2020, 2020).setBackgroundColor(0x112233);

        scene.add.polygon(600, 490, [ 0, 0, 100, 20, 60, 60, 110, 100, 0, 80 ], 0x333333).setStrokeStyle(8, 0x55ddff).setScale(-1, 1.2);
    }
});

SCENES.push({
    name: 'stroke-hard-cases',
    title: 'Stroked paths: the hard cases',
    note: 'Paths made to be awkward, all drawn so you can see through them, over a white bar. Top row: a path with steps much smaller than the width of its line, a staircase, and a path which doubles back on itself. Middle row: a path which crosses itself, a zigzag whose lines are shorter than the line is wide, and a path with two points in the same place. Bottom row: two paths stroked at once with only the second closed, a closed path of two points, and 200 short random lines.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var i;

        g.fillStyle(0xffffff, 1);
        g.fillRect(20, 80, 760, 16);
        g.fillRect(20, 280, 760, 16);
        g.fillRect(20, 480, 760, 16);

        g.lineStyle(20, 0xff5577, 0.5);
        g.beginPath();
        g.moveTo(30, 100);
        g.lineTo(100, 100);
        g.lineTo(100, 97);
        g.lineTo(170, 97);
        g.lineTo(173, 94);
        g.lineTo(240, 94);
        g.strokePath();

        g.lineStyle(16, 0x3355ff, 0.5);
        g.beginPath();
        g.moveTo(290, 140);

        for (i = 1; i <= 24; i++)
        {
            g.lineTo(290 + Math.ceil(i / 2) * 8, 140 - Math.floor(i / 2) * 8);
        }

        g.strokePath();

        g.lineStyle(14, 0x22aa55, 0.5);
        g.beginPath();
        g.moveTo(450, 60);
        g.lineTo(600, 60);
        g.lineTo(480, 64);
        g.lineTo(480, 130);
        g.lineTo(484, 40);
        g.strokePath();

        g.lineStyle(10, 0xffcc00, 0.5);
        g.beginPath();
        g.moveTo(640, 40);
        g.lineTo(760, 40);
        g.lineTo(760, 40);
        g.lineTo(760, 140);
        g.lineTo(640, 140);
        g.lineTo(640, 140);
        g.lineTo(700, 90);
        g.strokePath();

        g.lineStyle(14, 0xff5577, 0.5);
        g.beginPath();
        g.moveTo(40, 230);
        g.lineTo(200, 340);
        g.lineTo(200, 230);
        g.lineTo(40, 340);
        g.lineTo(120, 220);
        g.strokePath();

        g.lineStyle(24, 0x3355ff, 0.5);
        g.beginPath();
        g.moveTo(270, 270);

        for (i = 1; i <= 30; i++)
        {
            g.lineTo(270 + i * 6, (i % 2) ? 300 : 270);
        }

        g.strokePath();

        g.lineStyle(12, 0x22aa55, 0.5);
        g.beginPath();
        g.moveTo(520, 240);
        g.lineTo(600, 330);
        g.lineTo(600, 330);
        g.lineTo(680, 240);
        g.lineTo(760, 330);
        g.strokePath();

        //  Only the second path is closed, but both are stroked at once.
        g.lineStyle(8, 0xffcc00, 0.5);
        g.beginPath();
        g.moveTo(40, 440);
        g.lineTo(120, 540);
        g.lineTo(160, 450);
        g.moveTo(200, 440);
        g.lineTo(280, 540);
        g.lineTo(320, 450);
        g.closePath();
        g.strokePath();

        g.lineStyle(12, 0xff5577, 0.5);
        g.beginPath();
        g.moveTo(380, 450);
        g.lineTo(460, 540);
        g.closePath();
        g.strokePath();

        seed = 99;

        g.lineStyle(6, 0x3355ff, 0.5);
        g.beginPath();
        g.moveTo(640, 490);

        var px = 640;
        var py = 490;

        for (i = 0; i < 200; i++)
        {
            px = Math.max(520, Math.min(770, px + between(-14, 14)));
            py = Math.max(420, Math.min(580, py + between(-14, 14)));
            g.lineTo(px, py);
        }

        g.strokePath();
    }
});

SCENES.push({
    name: 'stroke-textures',
    title: 'Stroked paths in textures, through filters, and lit',
    canvas: false,
    note: 'The same see-through path and star, drawn six ways. Top: straight to the screen, into a Render Texture, and that texture twice the size. Bottom: in a Dynamic Texture on an Image which is turned, with a filter on the Graphics, and lit. Each line of a path works out which pixels are its own from where the pixel is in the framebuffer, so every one of these has to agree.',
    create: function (scene)
    {
        function draw (g)
        {
            g.lineStyle(16, 0xff5577, 0.5);
            g.beginPath();
            g.moveTo(10, 20);
            g.lineTo(50, 110);
            g.lineTo(90, 20);
            g.lineTo(130, 110);
            g.lineTo(170, 20);
            g.strokePath();

            var star = [];

            for (var i = 0; i < 10; i++)
            {
                var r = (i % 2) ? 18 : 44;
                var a = i * Math.PI / 5 - Math.PI / 2;

                star.push({ x: 100 + Math.cos(a) * r, y: 70 + Math.sin(a) * r });
            }

            g.lineStyle(6, 0x55ddff, 0.7);
            g.strokePoints(star, true, true);
        }

        draw(scene.add.graphics({ x: 20, y: 30 }));

        var source = scene.make.graphics({}, false);

        draw(source);

        var rt = scene.add.renderTexture(320, 95, 200, 128);

        rt.draw(source, 0, 0);
        rt.render();

        scene.add.image(600, 150, rt.texture).setScale(2);

        var dt = scene.textures.addDynamicTexture('strokes', 200, 128);

        dt.draw(source, 0, 0);
        dt.render();

        scene.add.image(130, 440, 'strokes').setRotation(0.3);

        var filtered = scene.add.graphics({ x: 280, y: 360 });

        draw(filtered);
        filtered.enableFilters();
        filtered.filters.internal.addColorMatrix();

        var lit = scene.add.graphics({ x: 540, y: 360 });

        draw(lit);
        lit.setLighting(true);

        scene.lights.enable();
        scene.lights.setAmbientColor(0x606060);
        scene.lights.addLight(640, 420, 300, 0xffffff, 2);
    }
});

SCENES.push({
    name: 'stroke-miter-limit',
    title: 'Stroked paths: the miter limit',
    note: 'Top row: turns of 20, 45, 90, 135, 160 and 172 degrees with the default miter limit of 10. Second row: the same, in a Graphics made with `miterLimit: 1`, which cuts every join off, as before 4.3. Third row: one Graphics, and one turn of 110 degrees, stroked after `miterLimit(1)`, `(1.5)`, `(2)`, `(4)` and `()`, which goes back to the default. Then a star you can see through with `miterLimit(1)`, and two triangles in a Graphics whose `defaultMiterLimit` was set to 1 after they were drawn, the second with a limit of its own. Bottom row: Star, Triangle and Polygon Shapes with `setMiterLimit(1)`, a Star without, and a Rectangle Shape and a `strokeRect` with a limit of 1, which stay square.',
    create: function (scene)
    {
        var rad = Math.PI / 180;

        function elbow (g, x, y, turn, width, arm)
        {
            var half = (180 - turn) * rad / 2;

            g.beginPath();
            g.moveTo(x - Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.lineTo(x, y);
            g.lineTo(x + Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.strokePath();
        }

        var pointed = scene.add.graphics();
        var cut = scene.add.graphics({ miterLimit: 1 });

        pointed.lineStyle(14, 0xffffff, 1);
        cut.lineStyle(14, 0xffcc00, 1);

        [ 20, 45, 90, 135, 160, 172 ].forEach(function (turn, i)
        {
            elbow(pointed, 70 + i * 130, 62, turn, 14, 70);
            elbow(cut, 70 + i * 130, 172, turn, 14, 70);
        });

        //  One Graphics object, with a limit for each path.
        var g = scene.add.graphics();

        g.lineStyle(14, 0x55ddff, 1);

        [ 1, 1.5, 2, 4, undefined ].forEach(function (limit, i)
        {
            g.miterLimit(limit);
            elbow(g, 60 + i * 90, 290, 110, 14, 70);
        });

        g.fillStyle(0xffffff, 1);
        g.fillRect(470, 320, 120, 24);

        var star = [];

        for (var i = 0; i < 10; i++)
        {
            var r = (i % 2) ? 22 : 54;
            var a = i * 36 * rad - Math.PI / 2;

            star.push({ x: 530 + Math.cos(a) * r, y: 335 + Math.sin(a) * r });
        }

        g.lineStyle(10, 0xff5577, 0.5);
        g.miterLimit(1);
        g.strokePoints(star, true, true);

        //  The default is read at render, so it changes what is already drawn.
        var later = scene.add.graphics();

        later.lineStyle(10, 0x88ff66, 1);
        later.strokeTriangle(620, 380, 660, 290, 700, 380);
        later.miterLimit(10);
        later.strokeTriangle(710, 380, 750, 290, 790, 380);
        later.defaultMiterLimit = 1;

        //  Shapes
        scene.add.star(70, 500, 5, 22, 50).setStrokeStyle(8, 0xffcc00).setMiterLimit(1);
        scene.add.star(200, 500, 5, 22, 50).setStrokeStyle(8, 0xffcc00);
        scene.add.triangle(320, 500, 0, 90, 45, 0, 90, 90).setStrokeStyle(8, 0x55ddff).setMiterLimit(1);
        scene.add.polygon(450, 500, [ 0, 0, 100, 20, 60, 90, 10, 70 ]).setStrokeStyle(8, 0xff5577).setMiterLimit(1);
        scene.add.rectangle(580, 500, 90, 70).setStrokeStyle(8, 0xffffff).setMiterLimit(1);

        var rect = scene.add.graphics({ miterLimit: 1 });

        rect.lineStyle(8, 0x88ff66, 1);
        rect.strokeRect(670, 465, 90, 70);
    }
});

SCENES.push({
    name: 'gradient-fills',
    title: 'Gradient fills: every shape which can be filled',
    note: 'Top row: `fillLinearGradient` with three colors, across a rectangle, a triangle, a circle, an ellipse, a rounded rectangle, a slice, an arc filled on its own, a star from `fillPoints` and a path with an arc in it. Second row: the same shapes with `fillRadialGradient`. Third row: stripes made of stops which share an offset, on a rectangle and a circle; stops with alpha, over stripes; one gradient shared by five circles; and a ball, whose gradient is centered away from its middle. Bottom row: a gradient with 8 stops across the screen, at an angle.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var three = [ 0xff3366, 0xffcc00, 0x33ccff ];

        function shapes (y, style)
        {
            var star = [];

            for (var i = 0; i < 10; i++)
            {
                var r = (i % 2) ? 16 : 38;
                var a = i * Math.PI / 5 - Math.PI / 2;

                star.push({ x: 660 + Math.cos(a) * r, y: y + Math.sin(a) * r });
            }

            style(10, 80); g.fillRect(10, y - 35, 70, 70);
            style(95, 165); g.fillTriangle(95, y + 35, 130, y - 35, 165, y + 35);
            style(180, 250); g.fillCircle(215, y, 35);
            style(265, 345); g.fillEllipse(305, y, 80, 50);
            style(360, 440); g.fillRoundedRect(360, y - 30, 80, 60, 16);
            style(455, 525); g.slice(490, y, 35, 0.5, 5.2); g.fillPath();
            style(540, 610); g.beginPath(); g.arc(575, y, 35, 2.4, 0.7); g.fillPath();
            style(622, 698); g.fillPoints(star, true);
            style(715, 790);
            g.beginPath();
            g.moveTo(715, y + 30);
            g.lineTo(715, y - 10);
            g.arc(752, y - 10, 37, Math.PI, 0);
            g.lineTo(790, y + 30);
            g.closePath();
            g.fillPath();
        }

        shapes(60, function (left, right)
        {
            g.fillLinearGradient(left, 0, right, 0, three);
        });

        shapes(160, function (left, right)
        {
            g.fillRadialGradient((left + right) / 2, 160, 4, (right - left) / 2, three);
        });

        //  Hard edges
        var bands = [];

        [ 0xffffff, 0xff3366, 0xffcc00, 0x33ccff, 0x66ff99 ].forEach(function (color, i)
        {
            bands.push({ color: color, offset: i / 5 }, { color: color, offset: (i + 1) / 5 });
        });

        g.fillLinearGradient(10, 230, 130, 330, bands);
        g.fillRect(10, 230, 120, 100);
        g.fillRadialGradient(200, 280, 0, 50, bands);
        g.fillCircle(200, 280, 50);

        //  Alpha, over stripes
        for (var i = 0; i < 9; i++)
        {
            g.fillStyle((i % 2) ? 0x222222 : 0xdddddd, 1);
            g.fillRect(270 + i * 20, 230, 20, 100);
        }

        g.fillLinearGradient(270, 0, 450, 0, [ { color: 0xff0000, alpha: 0 }, { color: 0xff0000, alpha: 1 }, { color: 0x0000ff, alpha: 0.25 } ]);
        g.fillRoundedRect(270, 240, 180, 80, 20);

        //  One gradient, five circles
        g.fillLinearGradient(470, 0, 690, 0, [ 0xff3366, 0xffcc00, 0x66ff99, 0x33ccff ]);

        for (i = 0; i < 5; i++)
        {
            g.fillCircle(490 + i * 45, 280, 20);
        }

        //  A ball
        g.fillRadialGradient(730, 262, 2, 70, [ 0xffffff, { color: 0x33ccff, offset: 0.3 }, 0x06283d ]);
        g.fillCircle(745, 280, 42);

        //  Many stops, at an angle
        g.fillLinearGradient(10, 360, 790, 520, [ 0xff0000, 0xff8800, 0xffff00, 0x00ff00, 0x00ffff, 0x0000ff, 0x8800ff, 0xff00ff ]);
        g.fillRoundedRect(10, 360, 780, 220, 40);
    }
});

SCENES.push({
    name: 'gradient-edge-cases',
    title: 'Gradient fills: transforms, alpha and edge cases',
    note: 'Top row: a Graphics object which is turned and scaled, with a linear and a radial gradient; the same drawn with `translateCanvas`, `rotateCanvas` and `scaleCanvas`; and a Graphics object with an alpha of 0.5, over stripes. Second row: a gradient with one stop; stops given out of order; a gradient which starts and ends inside the shape; a radial gradient whose inner radius is the larger; a linear gradient with no length and a radial one with equal radii, which draw nothing, so only the outlines show; and `fillStyle` after a gradient, which goes back to one color. Third row: 40 different gradients in one Graphics object, which is more than the texture has rows to begin with. Bottom: gradients on a `fillRect` larger than the screen, and on a tiny circle.',
    create: function (scene)
    {
        var three = [ 0xff3366, 0xffcc00, 0x33ccff ];

        //  Turned and scaled
        var turned = scene.add.graphics({ x: 90, y: 80 });

        turned.fillLinearGradient(-50, 0, 50, 0, three);
        turned.fillRoundedRect(-50, -30, 100, 60, 14);
        turned.setRotation(0.5).setScale(1.3, 0.9);

        var turned2 = scene.add.graphics({ x: 250, y: 80 });

        turned2.fillRadialGradient(0, 0, 5, 50, three);
        turned2.fillRect(-50, -30, 100, 60);
        turned2.setRotation(-0.4).setScale(0.9, 1.4);

        //  The same, with the transform in the command list
        var g = scene.add.graphics();

        g.save();
        g.translateCanvas(410, 80);
        g.rotateCanvas(0.5);
        g.scaleCanvas(1.3, 0.9);
        g.fillLinearGradient(-50, 0, 50, 0, three);
        g.fillRoundedRect(-50, -30, 100, 60, 14);
        g.restore();

        g.save();
        g.translateCanvas(560, 80);
        g.rotateCanvas(-0.4);
        g.scaleCanvas(0.9, 1.4);
        g.fillRadialGradient(0, 0, 5, 50, three);
        g.fillRect(-50, -30, 100, 60);
        g.restore();

        //  Alpha of the object
        for (var i = 0; i < 7; i++)
        {
            g.fillStyle((i % 2) ? 0x222222 : 0xdddddd, 1);
            g.fillRect(650 + i * 20, 30, 20, 100);
        }

        var faded = scene.add.graphics().setAlpha(0.5);

        faded.fillLinearGradient(650, 0, 790, 0, three);
        faded.fillCircle(720, 80, 48);

        //  Second row
        g.fillLinearGradient(10, 0, 110, 0, [ 0x66ff99 ]);
        g.fillRect(10, 180, 100, 70);

        g.fillLinearGradient(130, 0, 230, 0, [ { color: 0xff3366, offset: 0.8 }, { color: 0xffcc00, offset: 0.2 }, { color: 0x33ccff, offset: 0.5 }, 0xffffff ]);
        g.fillRect(130, 180, 100, 70);

        g.fillLinearGradient(290, 0, 310, 0, three);
        g.fillRect(250, 180, 100, 70);

        g.fillRadialGradient(420, 215, 50, 5, three);
        g.fillRect(370, 180, 100, 70);

        g.lineStyle(2, 0xffffff, 1);
        g.fillLinearGradient(540, 215, 540, 215, three);
        g.fillRect(490, 180, 100, 70);
        g.strokeRect(490, 180, 100, 70);
        g.fillRadialGradient(650, 215, 30, 30, three);
        g.fillCircle(650, 215, 35);
        g.fillTriangle(600, 250, 650, 180, 700, 250);
        g.strokeCircle(650, 215, 35);

        g.fillStyle(0xff3366, 1);
        g.fillCircle(750, 215, 35);

        //  More gradients than rows
        for (i = 0; i < 40; i++)
        {
            g.fillLinearGradient(0, 290, 0, 370, [ Phaser.Display.Color.HSVToRGB(i / 40, 1, 1).color, 0x000000, Phaser.Display.Color.HSVToRGB((i / 40 + 0.5) % 1, 1, 1).color ]);
            g.fillRect(10 + i * 19.5, 290, 17, 80);
        }

        //  Larger than the screen, and tiny
        g.fillLinearGradient(0, 0, 800, 0, [ 0x000000, 0xffffff, 0x000000, 0xffffff, 0x000000 ]);
        g.fillRect(-2000, 400, 5000, 60);

        g.fillRadialGradient(400, 520, 0, 600, [ 0xffffff, 0xff3366, 0x33ccff, 0x000000 ]);
        g.fillRect(-2000, 480, 5000, 80);

        g.fillRadialGradient(40, 580, 0, 3, [ 0xffffff, 0xff0000 ]);
        g.fillCircle(40, 580, 3);
        g.fillLinearGradient(58, 0, 62, 0, [ 0xffffff, 0xff0000 ]);
        g.fillCircle(60, 580, 2);
        g.fillRect(70, 578, 4, 4);
    }
});

SCENES.push({
    name: 'gradient-lines',
    title: 'Gradient lines',
    note: 'New in 4.3: `lineLinearGradient` and `lineRadialGradient`. Row 1: a path with sharp joins, a closed path, a rounded rectangle, a rectangle and a triangle. Row 2: a circle, an ellipse, arcs, a slice, and single lines out from a point. Row 3: a spiral, a see-through path over a bar, a path with the joins cut off, a wide line and thin lines. The bottom row is drawn inside `rotateCanvas` and `scaleCanvas`, with a gradient which has no length last, which draws nothing.',
    create: function (scene)
    {
        var g = scene.add.graphics();
        var rainbow = [ 0xff3366, 0xffcc00, 0x33ff99, 0x33ccff, 0xcc66ff ];
        var i, a;

        //  Row 1
        g.lineLinearGradient(10, 20, 0, 170, 0, rainbow);
        g.beginPath();
        g.moveTo(25, 110);
        g.lineTo(55, 30);
        g.lineTo(85, 110);
        g.lineTo(115, 30);
        g.lineTo(145, 110);
        g.lineTo(165, 60);
        g.strokePath();

        g.lineLinearGradient(8, 200, 20, 320, 120, [ 0xffffff, 0xff3366, 0x3333ff ]);
        g.beginPath();
        g.moveTo(260, 25);
        g.lineTo(325, 115);
        g.lineTo(195, 115);
        g.closePath();
        g.strokePath();

        g.lineLinearGradient(12, 0, 20, 0, 120, [ 0x33ccff, { color: 0xffffff, offset: 0.5 }, { color: 0xff9933, offset: 0.5 }, 0xff3366 ]);
        g.strokeRoundedRect(355, 25, 130, 90, 24);

        g.lineRadialGradient(10, 570, 70, 20, 90, [ 0xffff66, 0xff3366, 0x3333ff ]);
        g.strokeRect(515, 25, 110, 90);

        g.lineLinearGradient(9, 660, 0, 780, 0, [ 0x33ff99, 0x3333ff ]);
        g.strokeTriangle(720, 22, 780, 118, 660, 118);

        //  Row 2
        g.lineLinearGradient(14, 30, 150, 130, 250, rainbow);
        g.strokeCircle(80, 200, 48);

        g.lineRadialGradient(10, 225, 200, 20, 75, [ 0xffffff, 0x33ccff, 0x3333ff ]);
        g.strokeEllipse(225, 200, 140, 80);

        g.lineLinearGradient(16, 320, 0, 440, 0, [ 0xff3366, 0xffcc00, 0x33ff99 ]);
        g.beginPath();
        g.arc(380, 200, 45, Math.PI * 0.75, Math.PI * 2.25);
        g.strokePath();

        g.lineLinearGradient(6, 0, 150, 0, 250, [ 0xffffff, 0xcc66ff ]);
        g.beginPath();
        g.arc(380, 200, 22, 0, Math.PI * 1.2);
        g.strokePath();

        g.lineRadialGradient(6, 500, 200, 0, 55, [ 0xffffff, 0xff9933, 0xff3366 ]);
        g.slice(500, 200, 52, 0.4, Math.PI * 1.7);
        g.strokePath();

        g.lineRadialGradient(4, 680, 200, 6, 62, [ 0xffffff, 0x33ccff, { color: 0x3333ff, alpha: 0 } ]);

        for (i = 0; i < 24; i++)
        {
            a = i / 24 * Math.PI * 2;

            g.lineBetween(680 + Math.cos(a) * 8, 200 + Math.sin(a) * 8, 680 + Math.cos(a) * 60, 200 + Math.sin(a) * 60);
        }

        //  Row 3
        g.lineRadialGradient(5, 85, 345, 0, 62, [ 0xffffff, 0xffcc00, 0xff3366, 0x3333ff ]);
        g.beginPath();

        for (i = 0; i <= 150; i++)
        {
            a = i * 0.16;

            if (i === 0)
            {
                g.moveTo(85, 345);
            }
            else
            {
                g.lineTo(85 + Math.cos(a) * i * 0.4, 345 + Math.sin(a) * i * 0.4);
            }
        }

        g.strokePath();

        g.fillStyle(0xffffff, 1);
        g.fillRect(180, 335, 150, 20);
        g.lineLinearGradient(18, 180, 0, 330, 0, [ { color: 0xff3366, alpha: 0.2 }, { color: 0x33ccff, alpha: 0.9 } ]);
        g.beginPath();
        g.moveTo(190, 400);
        g.lineTo(225, 295);
        g.lineTo(255, 400);
        g.lineTo(290, 295);
        g.lineTo(320, 400);
        g.strokePath();

        g.miterLimit(1);
        g.lineLinearGradient(14, 0, 290, 0, 400, [ 0x33ff99, 0xffcc00, 0xff3366 ]);
        g.strokePoints([ { x: 365, y: 395 }, { x: 395, y: 300 }, { x: 425, y: 395 }, { x: 455, y: 300 }, { x: 485, y: 395 } ]);
        g.miterLimit();

        g.lineLinearGradient(40, 520, 0, 650, 0, rainbow);
        g.lineBetween(520, 320, 650, 320);
        g.lineLinearGradient(1, 520, 0, 650, 0, rainbow);
        g.lineBetween(520, 360.5, 650, 360.5);
        g.lineLinearGradient(2, 520, 0, 650, 0, rainbow);
        g.lineBetween(520, 375, 650, 395);

        g.lineRadialGradient(3, 730, 345, 10, 60, [ 0xff3366, 0xffffff, 0x33ccff ]);

        for (i = 0; i < 5; i++)
        {
            g.strokeCircle(730, 345, 12 + i * 11);
        }

        //  Row 4
        g.save();
        g.translateCanvas(110, 510);
        g.rotateCanvas(0.35);
        g.scaleCanvas(1.5, 0.8);
        g.lineLinearGradient(10, -50, 0, 50, 0, rainbow);
        g.strokeRect(-50, -40, 100, 80);
        g.lineRadialGradient(6, 0, 0, 0, 30, [ 0xffffff, 0xff3366 ]);
        g.strokeCircle(0, 0, 25);
        g.restore();

        g.save();
        g.translateCanvas(330, 510);
        g.scaleCanvas(2, 2);
        g.lineLinearGradient(5, -30, 0, 30, 0, [ 0x33ccff, 0xffffff, 0xff3366 ]);
        g.beginPath();
        g.moveTo(-30, 15);
        g.lineTo(-10, -20);
        g.lineTo(10, 15);
        g.lineTo(30, -20);
        g.strokePath();
        g.restore();

        //  A fill gradient and a line gradient at the same time
        g.fillRadialGradient(520, 490, 0, 80, [ 0xffffff, 0x33ccff, 0x3333ff ]);
        g.lineLinearGradient(8, 460, 0, 600, 0, [ 0xffcc00, 0xff3366 ]);
        g.fillRoundedRect(460, 460, 140, 100, 20);
        g.strokeRoundedRect(460, 460, 140, 100, 20);

        //  No length: nothing is drawn
        g.lineLinearGradient(20, 700, 500, 700, 500, [ 0xff0000, 0x00ff00 ]);
        g.strokeRect(640, 450, 130, 110);
        g.lineBetween(640, 450, 770, 560);
        g.lineRadialGradient(20, 700, 500, 40, 40, [ 0xff0000, 0x00ff00 ]);
        g.strokeCircle(705, 505, 40);
        g.strokeTriangle(650, 460, 760, 460, 705, 550);

        //  And a single color again
        g.lineStyle(3, 0xffffff, 1);
        g.strokeCircle(705, 505, 20);
    }
});

SCENES.push({
    name: 'gradient-shapes',
    title: 'Shapes filled with gradients',
    note: 'New in 4.3: `setFillLinearGradient` and `setFillRadialGradient` on Shape Game Objects. Row 1: a rectangle, a rounded rectangle, a circle, an ellipse and an arc. Row 2: a star, a polygon, a triangle, a curve and an ellipse of six sides. Row 3: the same sorts of Shape turned, scaled and with other origins, and one in a Container. Row 4: a grid, a gradient with see-through stops over a bar, one with a hard edge, a Shape with an alpha, and a gradient with no length, which draws nothing.',
    create: function (scene)
    {
        var sunset = [ 0xffcc00, 0xff3366, 0x6633cc ];
        var ball = [ 0xffffff, { color: 0x33ccff, offset: 0.3 }, 0x112266 ];

        //  Row 1
        scene.add.rectangle(85, 75, 130, 100).setFillLinearGradient(0, 0, 130, 100, sunset);
        scene.add.rectangle(240, 75, 130, 100).setRounded(28).setFillLinearGradient(0, 0, 0, 100, [ 0x33ff99, 0x33ccff, 0x3333ff ]);
        scene.add.circle(385, 75, 52).setFillRadialGradient(36, 34, 0, 80, ball);
        scene.add.ellipse(530, 75, 150, 90).setFillLinearGradient(0, 0, 150, 0, [ 0xff3366, 0xffffff, 0x33ccff ]);
        scene.add.arc(690, 75, 55, 30, 300).setFillRadialGradient(55, 55, 10, 55, sunset);

        //  Row 2
        scene.add.star(85, 215, 5, 26, 58).setFillRadialGradient(58, 58, 0, 58, [ 0xffffff, 0xffcc00, 0xff6600 ]);
        scene.add.polygon(240, 215, [ 0, 30, 50, 0, 120, 10, 130, 70, 80, 110, 20, 90 ]).setFillLinearGradient(0, 0, 130, 110, [ 0xcc66ff, 0x33ccff, 0x33ff99 ]);
        scene.add.triangle(385, 215, 0, 110, 60, 0, 120, 110).setFillLinearGradient(0, 110, 0, 0, [ 0x3333ff, 0xff3366, 0xffff66 ]);

        var curve = new Phaser.Curves.Spline([ 0, 60, 30, 0, 70, 50, 110, 5, 150, 60, 110, 110, 40, 100 ]);

        scene.add.curve(530, 215, curve).setFillLinearGradient(0, 0, 150, 110, sunset);
        scene.add.ellipse(690, 215, 110, 110).setSmoothness(6).setFillLinearGradient(0, 0, 110, 110, [ 0x33ccff, 0xffffff, 0xff3366 ]);

        //  Row 3
        scene.add.rectangle(85, 355, 120, 70).setAngle(25).setFillLinearGradient(0, 0, 120, 0, sunset);
        scene.add.ellipse(240, 355, 70, 50).setScale(1.8, 1.2).setAngle(-20).setFillRadialGradient(35, 25, 0, 35, ball);
        scene.add.rectangle(330, 310, 110, 90).setOrigin(0).setRounded(20).setFillLinearGradient(0, 0, 110, 90, [ 0xffff66, 0xff3366 ]);
        scene.add.star(530, 355, 6, 20, 40).setScale(1.4).setAngle(15).setOrigin(0.3, 0.7).setFillLinearGradient(0, 0, 80, 80, [ 0x33ff99, 0x3333ff ]);

        var container = scene.add.container(690, 355).setScale(1.3).setAngle(-15);

        container.add(scene.add.circle(0, 0, 36).setFillRadialGradient(24, 24, 0, 56, [ 0xffffff, 0xff3366, 0x330011 ]));
        container.add(scene.add.triangle(0, 0, 0, 30, 15, 0, 30, 30).setFillLinearGradient(0, 0, 30, 30, [ 0xffffff, 0x33ccff ]));

        //  Row 4
        scene.add.grid(85, 500, 130, 120, 26, 24).setFillLinearGradient(0, 0, 130, 120, [ 0x33ccff, 0xcc66ff, 0xff3366 ]).setAltFillStyle(0x222233);

        scene.add.rectangle(240, 500, 140, 24, 0xffffff);
        scene.add.circle(240, 500, 55).setFillRadialGradient(55, 55, 0, 55, [ { color: 0xff3366, alpha: 0.9 }, { color: 0x33ccff, alpha: 0.5, offset: 0.6 }, { color: 0x33ccff, alpha: 0 } ]);

        scene.add.rectangle(385, 500, 120, 110).setRounded(16).setFillLinearGradient(0, 0, 120, 0, [ 0xffcc00, { color: 0xffcc00, offset: 0.5 }, { color: 0x3333ff, offset: 0.5 }, 0x3333ff ]);

        scene.add.rectangle(530, 500, 140, 24, 0xffffff);
        scene.add.ellipse(530, 500, 130, 100).setAlpha(0.5).setFillLinearGradient(0, 0, 130, 100, sunset);

        //  No length: the fill isn't drawn, but the stroke is
        scene.add.rectangle(690, 480, 110, 50).setFillLinearGradient(20, 20, 20, 20, sunset).setStrokeStyle(3, 0xffffff);
        scene.add.circle(660, 545, 22).setFillRadialGradient(22, 22, 10, 10, sunset).setStrokeStyle(3, 0xffffff);

        //  Back to a single color
        scene.add.circle(725, 545, 22).setFillRadialGradient(22, 22, 0, 22, sunset).setFillStyle(0x33ff99);
    }
});

SCENES.push({
    name: 'gradient-shape-strokes',
    title: 'Shapes stroked with gradients',
    note: 'New in 4.3: `setStrokeLinearGradient` and `setStrokeRadialGradient` on Shape Game Objects. Row 1: a rectangle, a rounded rectangle, a circle, an ellipse and an open arc. Row 2: a star, a polygon, a triangle, a curve, a closed arc and lines. Row 3: Shapes which are filled with one gradient and stroked with another, turned and scaled. Row 4: a grid, a star with its joins cut off, a see-through line, and a gradient with no length, which draws no line.',
    create: function (scene)
    {
        var rainbow = [ 0xff3366, 0xffcc00, 0x33ff99, 0x33ccff, 0xcc66ff ];
        var fire = [ 0xffffff, 0xffcc00, 0xff3366 ];

        //  Row 1
        scene.add.rectangle(85, 75, 120, 90).setStrokeLinearGradient(10, 0, 0, 120, 90, rainbow);
        scene.add.rectangle(240, 75, 120, 90).setRounded(26).setStrokeLinearGradient(8, 0, 0, 0, 90, [ 0x33ccff, 0xffffff, 0xff3366 ]);
        scene.add.circle(385, 75, 48).setStrokeRadialGradient(14, 20, 20, 10, 100, fire);
        scene.add.ellipse(530, 75, 140, 80).setStrokeLinearGradient(9, 0, 0, 140, 0, rainbow);
        scene.add.arc(690, 75, 48, 140, 40).setClosePath(false).setStrokeLinearGradient(12, 0, 0, 96, 0, [ 0x33ff99, 0x3333ff ]);

        //  Row 2
        scene.add.star(85, 215, 5, 24, 54).setStrokeLinearGradient(7, 0, 0, 108, 108, rainbow);
        scene.add.polygon(240, 215, [ 0, 30, 50, 0, 120, 10, 130, 70, 80, 110, 20, 90 ]).setStrokeRadialGradient(8, 65, 55, 20, 75, [ 0x3333ff, 0x33ccff, 0xffffff ]);
        scene.add.triangle(385, 215, 0, 100, 55, 0, 110, 100).setStrokeLinearGradient(9, 0, 100, 0, 0, fire);

        var curve = new Phaser.Curves.Spline([ 0, 60, 30, 0, 70, 50, 110, 5, 150, 60, 110, 110, 40, 100 ]);

        scene.add.curve(530, 215, curve).setClosePath(false).setStrokeLinearGradient(8, 0, 0, 150, 0, rainbow);
        scene.add.arc(660, 215, 40, 30, 300).setStrokeLinearGradient(6, 0, 0, 80, 80, fire);

        scene.add.line(0, 0, 720, 165, 780, 265).setOrigin(0).setLineWidth(10).setStrokeLinearGradient(10, 720, 165, 780, 265, rainbow);
        scene.add.line(0, 0, 780, 165, 720, 265).setOrigin(0).setLineWidth(3).setStrokeLinearGradient(3, 0, 165, 0, 265, [ 0xffffff, 0x33ccff ]);

        //  Row 3
        scene.add.rectangle(85, 355, 110, 70).setAngle(20).setRounded(18)
            .setFillLinearGradient(0, 0, 0, 70, [ 0x222266, 0x6633cc ])
            .setStrokeLinearGradient(6, 0, 0, 110, 0, [ 0x33ccff, 0xff3366 ]);
        scene.add.circle(240, 355, 46)
            .setFillRadialGradient(32, 30, 0, 70, [ 0xffffff, 0xff9933, 0x661100 ])
            .setStrokeLinearGradient(8, 0, 0, 0, 92, [ 0xffff66, 0xff3366 ]);
        scene.add.star(385, 355, 7, 26, 46).setAngle(12).setScale(1.2, 0.9)
            .setFillRadialGradient(46, 46, 0, 46, [ 0xffffff, 0x33ff99, 0x116633 ])
            .setStrokeLinearGradient(5, 0, 0, 92, 92, [ 0xffffff, 0x3333ff ]);
        scene.add.ellipse(530, 355, 130, 70).setAngle(-15)
            .setFillLinearGradient(0, 0, 130, 0, [ 0x330066, 0xcc66ff ])
            .setStrokeRadialGradient(7, 65, 35, 20, 70, [ 0xffffff, 0xffcc00 ]);
        scene.add.triangle(690, 355, 0, 100, 55, 0, 110, 100).setAngle(180)
            .setFillLinearGradient(0, 0, 110, 100, [ 0x33ccff, 0x112266 ])
            .setStrokeLinearGradient(6, 0, 0, 110, 0, fire);

        //  Row 4
        scene.add.grid(85, 500, 130, 120, 26, 24, 0x222233).setStrokeLinearGradient(2, 0, 0, 130, 120, rainbow);
        scene.add.star(240, 500, 5, 22, 52).setMiterLimit(1).setStrokeLinearGradient(10, 0, 0, 104, 0, rainbow);

        scene.add.rectangle(385, 500, 140, 24, 0xffffff);
        scene.add.star(385, 500, 4, 24, 54).setStrokeLinearGradient(14, 0, 0, 108, 0, [ { color: 0xff3366, alpha: 0.9 }, { color: 0x33ccff, alpha: 0.3 } ]);

        scene.add.polygon(530, 500, [ 0, 0, 120, 30, 20, 60, 120, 100 ]).setClosePath(false).setAlpha(0.6).setStrokeLinearGradient(12, 0, 0, 120, 100, fire);

        //  No length: the line isn't drawn, but the fill is
        scene.add.rectangle(690, 480, 110, 50, 0x334466).setStrokeLinearGradient(8, 20, 20, 20, 20, rainbow);
        scene.add.circle(660, 545, 22, 0x334466).setStrokeRadialGradient(8, 22, 22, 10, 10, rainbow);

        //  Back to a single color
        scene.add.circle(725, 545, 22).setStrokeLinearGradient(6, 0, 0, 44, 0, rainbow).setStrokeStyle(3, 0x33ff99);
    }
});

SCENES.push({
    name: 'stroke-round-joins',
    title: 'Stroked paths: round joins',
    note: 'Top row: turns of 20, 45, 90, 135, 160 and 172 degrees in a Graphics made with `lineJoin: \'round\'`. Second row: the same turns, twice as wide and half see-through, so an overlap would show. Third row: one Graphics, and one turn of 110 degrees, stroked after `lineJoin(\'miter\')`, `(\'bevel\')`, `(\'round\')` and `()`, which goes back to the default. Then a closed star you can see through, a zigzag with a gradient, and a path which has been stretched with `scaleCanvas`. Bottom row: Star, Triangle, Polygon and Curve Shapes with `setLineJoin(\'round\')`, and a Rectangle Shape and a `strokeRect`, which stay square.',
    create: function (scene)
    {
        var rad = Math.PI / 180;

        function elbow (g, x, y, turn, arm)
        {
            var half = (180 - turn) * rad / 2;

            g.beginPath();
            g.moveTo(x - Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.lineTo(x, y);
            g.lineTo(x + Math.sin(half) * arm, y + Math.cos(half) * arm);
            g.strokePath();
        }

        var round = scene.add.graphics({ lineJoin: 'round' });

        [ 20, 45, 90, 135, 160, 172 ].forEach(function (turn, i)
        {
            round.lineStyle(14, 0xffffff, 1);
            elbow(round, 70 + i * 130, 50, turn, 70);
            round.lineStyle(28, 0xffcc00, 0.5);
            elbow(round, 70 + i * 130, 160, turn, 70);
        });

        //  One Graphics object, with a join for each path.
        var g = scene.add.graphics();

        g.lineStyle(14, 0x55ddff, 1);

        [ 'miter', 'bevel', 'round', undefined ].forEach(function (join, i)
        {
            g.lineJoin(join);
            elbow(g, 60 + i * 90, 290, 110, 60);
        });

        g.fillStyle(0xffffff, 1);
        g.fillRect(370, 320, 120, 24);

        var star = [];

        for (var i = 0; i < 10; i++)
        {
            var r = (i % 2) ? 22 : 54;
            var a = i * 36 * rad - Math.PI / 2;

            star.push({ x: 430 + Math.cos(a) * r, y: 335 + Math.sin(a) * r });
        }

        g.lineStyle(12, 0xff5577, 0.5);
        g.lineJoin('round');
        g.strokePoints(star, true, true);

        g.lineLinearGradient(16, 510, 0, 650, 0, [ 0xff3366, 0xffcc00, 0x33ccff ]);
        g.beginPath();
        g.moveTo(510, 380);
        g.lineTo(540, 290);
        g.lineTo(570, 380);
        g.lineTo(600, 290);
        g.lineTo(630, 380);
        g.strokePath();

        var stretched = scene.add.graphics({ lineJoin: 'round' });

        stretched.translateCanvas(720, 335);
        stretched.scaleCanvas(1, 2.2);
        stretched.lineStyle(18, 0x88ff66, 1);
        stretched.beginPath();
        stretched.moveTo(-45, 18);
        stretched.lineTo(0, -18);
        stretched.lineTo(45, 18);
        stretched.strokePath();

        //  Shapes
        scene.add.star(70, 500, 5, 22, 50).setStrokeStyle(10, 0xffcc00).setLineJoin('round');
        scene.add.triangle(195, 500, 0, 90, 45, 0, 90, 90).setStrokeStyle(12, 0x55ddff, 0.6).setLineJoin('round');
        scene.add.polygon(320, 500, [ 0, 0, 100, 20, 60, 90, 10, 70 ]).setStrokeStyle(10, 0xff5577).setLineJoin('round');
        scene.add.polygon(445, 500, [ 0, 80, 30, 0, 60, 80, 90, 0 ]).setClosePath(false).setStrokeStyle(12, 0xffffff).setLineJoin('round');
        scene.add.rectangle(580, 500, 90, 70).setStrokeStyle(10, 0xffffff).setLineJoin('round');

        var rect = scene.add.graphics({ lineJoin: 'round' });

        rect.lineStyle(10, 0x88ff66, 1);
        rect.strokeRect(670, 465, 90, 70);
    }
});

if (typeof module !== 'undefined')
{
    module.exports = SCENES;
}
