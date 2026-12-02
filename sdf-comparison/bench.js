//  Adds a few Graphics scenarios to the performance harness of the phaser repo,
//  and runs its node-bench with them. The phaser repo is expected to be beside
//  this one. Set PHASER_REPO to use another.
//  node --expose-gc bench.js <scenario> [--geometry] [--no-sdf]
var root = process.env.PHASER_REPO || require('path').resolve(__dirname, '..', '..', 'phaser');
var S = require(root + '/scripts/perf/scenarios');
var W = S.width;
var H = S.height;
var N = 1000;

function gfx (draw)
{
    return {
        title: 'graphics test',
        create: function (scene, rnd)
        {
            var g = scene.add.graphics();

            for (var i = 0; i < N; i++) { draw(g, rnd() * W, rnd() * H, i); }

            return { g: g };
        }
    };
}

[ 4, 32, 256 ].forEach(function (r)
{
    S.scenarios['gfx-fill-circle-' + r] = gfx(function (g, x, y) { g.fillStyle(0xff8800, 1); g.fillCircle(x, y, r); });
    S.scenarios['gfx-stroke-circle-' + r] = gfx(function (g, x, y) { g.lineStyle(4, 0xffffff, 1); g.strokeCircle(x, y, r); });
    S.scenarios['arc-fill-' + r] = {
        title: 'arcs',
        create: function (scene, rnd)
        {
            for (var i = 0; i < N; i++) { scene.add.circle(rnd() * W, rnd() * H, r, 0xff8800); }

            return {};
        }
    };
});

S.scenarios['gfx-fill-rect'] = gfx(function (g, x, y) { g.fillStyle(0xff8800, 1); g.fillRect(x, y, 32, 32); });
S.scenarios['gfx-fill-rrect'] = gfx(function (g, x, y) { g.fillStyle(0xff8800, 1); g.fillRoundedRect(x, y, 64, 48, 8); });
S.scenarios['gfx-stroke-rrect'] = gfx(function (g, x, y) { g.lineStyle(3, 0xffffff, 1); g.strokeRoundedRect(x, y, 64, 48, 8); });
S.scenarios['gfx-fill-ellipse'] = gfx(function (g, x, y) { g.fillStyle(0xff8800, 1); g.fillEllipse(x, y, 64, 32); });
S.scenarios['gfx-stroke-ellipse'] = gfx(function (g, x, y) { g.lineStyle(3, 0xffffff, 1); g.strokeEllipse(x, y, 64, 32); });
S.scenarios['gfx-line'] = gfx(function (g, x, y) { g.lineStyle(3, 0xffffff, 1); g.lineBetween(x, y, x + 40, y + 25); });
S.scenarios['gfx-stroke-rect'] = gfx(function (g, x, y) { g.lineStyle(3, 0xffffff, 1); g.strokeRect(x, y, 64, 48); });
S.scenarios['gfx-arc-stroke'] = gfx(function (g, x, y, i) { g.lineStyle(4, 0xffffff, 1); g.beginPath(); g.arc(x, y, 32, i, i + 4.7); g.strokePath(); });
S.scenarios['gfx-slice-fill'] = gfx(function (g, x, y, i) { g.fillStyle(0xff8800, 1); g.slice(x, y, 32, i, i + 4.7); g.fillPath(); });
S.scenarios['gfx-arc-fill'] = gfx(function (g, x, y, i) { g.fillStyle(0xff8800, 1); g.beginPath(); g.arc(x, y, 32, i, i + 4.7); g.fillPath(); });
S.scenarios['arc-part-fill'] = {
    title: 'part arcs',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.arc(rnd() * W, rnd() * H, 32, i, i + 270, false, 0xff8800); }

        return {};
    }
};
S.scenarios['arc-part-stroke'] = {
    title: 'part arcs, stroked',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.arc(rnd() * W, rnd() * H, 32, i, i + 270).setStrokeStyle(4, 0xffffff, 1).setClosePath(false); }

        return {};
    }
};
S.scenarios['arc-stroke-32'] = {
    title: 'stroked arcs',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.circle(rnd() * W, rnd() * H, 32).setStrokeStyle(4, 0xffffff, 1); }

        return {};
    }
};
S.scenarios['ellipse-fill'] = {
    title: 'ellipses',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.ellipse(rnd() * W, rnd() * H, 64, 32, 0xff8800); }

        return {};
    }
};
S.scenarios['rrect-shape'] = {
    title: 'rounded rectangles',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.rectangle(rnd() * W, rnd() * H, 64, 48, 0xff8800).setRounded(8).setStrokeStyle(3, 0xffffff, 1); }

        return {};
    }
};
S.scenarios['gfx-polyline'] = gfx(function (g, x, y, i)
{
    g.lineStyle(4, 0xffffff, 1);
    g.beginPath();
    g.moveTo(x, y);

    for (var p = 1; p < 8; p++) { g.lineTo(x + p * 12, y + ((p + i) % 3) * 14 - 14); }

    g.strokePath();
});
S.scenarios['gfx-stroke-triangle'] = gfx(function (g, x, y) { g.lineStyle(3, 0xffffff, 1); g.strokeTriangle(x, y, x + 40, y + 10, x + 15, y + 36); });
S.scenarios['gfx-slice-stroke'] = gfx(function (g, x, y, i) { g.lineStyle(4, 0xffffff, 1); g.slice(x, y, 32, i, i + 4.7); g.strokePath(); });
S.scenarios['gfx-curve'] = {
    title: 'curves',
    create: function (scene, rnd)
    {
        var g = scene.add.graphics();

        //  100 curves of 64 lines each.
        for (var i = 0; i < 100; i++)
        {
            var x = rnd() * W;
            var y = rnd() * H;

            g.lineStyle(6, 0xffffff, 1);
            g.beginPath();
            g.moveTo(x, y);

            for (var p = 1; p <= 64; p++) { g.lineTo(x + p * 4, y + Math.sin(p * 0.2 + i) * 40); }

            g.strokePath();
        }

        return { g: g };
    }
};
//  Filled paths, which are cut into triangles. Each has the given number of points.
[ 8, 24, 64 ].forEach(function (count)
{
    S.scenarios['gfx-fill-path-' + count] = gfx(function (g, x, y, i)
    {
        g.fillStyle(0xff8800, 1);
        g.beginPath();

        for (var p = 0; p < count; p++)
        {
            var angle = p / count * Math.PI * 2;
            var radius = (p % 2) ? 14 + (i % 5) : 30;

            if (p === 0) { g.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius); }
            else { g.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius); }
        }

        g.closePath();
        g.fillPath();
    });
});
//  A path with two arcs in it, which is 200 points or so.
S.scenarios['gfx-fill-path-arcs'] = gfx(function (g, x, y)
{
    g.fillStyle(0xff8800, 1);
    g.beginPath();
    g.moveTo(x - 30, y);
    g.arc(x, y, 30, Math.PI, 0);
    g.lineTo(x + 12, y + 30);
    g.arc(x, y + 30, 12, 0, Math.PI);
    g.closePath();
    g.fillPath();
});
S.scenarios['star-stroke'] = {
    title: 'stars',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.star(rnd() * W, rnd() * H, 5, 12, 28).setStrokeStyle(3, 0xffffff); }

        return {};
    }
};
S.scenarios['arc-part-stroke-closed'] = {
    title: 'part arcs, stroked with their straight line',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.arc(rnd() * W, rnd() * H, 32, 20, 250).setStrokeStyle(4, 0xffffff); }

        return {};
    }
};
S.scenarios['line-shape'] = {
    title: 'lines',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.line(rnd() * W, rnd() * H, 0, 0, 40, 25, 0xffffff).setLineWidth(3); }

        return {};
    }
};
S.scenarios['images'] = {
    title: 'images',
    create: function (scene, rnd)
    {
        for (var i = 0; i < N; i++) { scene.add.image(rnd() * W, rnd() * H, 'tex0'); }

        return {};
    }
};

var name = process.argv[2];
var extra = process.argv.slice(3);

process.argv = [ process.argv[0], root + '/scripts/perf/node-bench.js', '--scenario', name, '--frames', process.env.FRAMES || '120', '--warmup', process.env.WARMUP || '60', '--json' ].concat(extra);

process.chdir(root);

require(root + '/scripts/perf/node-bench.js');
