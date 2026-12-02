//  Runs each Graphics scenario with triangles and then with signed distance fields,
//  one after the other, never two at once, and prints a table.
//  node bench-all.js
var cp = require('child_process');
var path = require('path');

var scenarios = [
    'gfx-fill-circle-4', 'gfx-fill-circle-32', 'gfx-fill-circle-256',
    'gfx-stroke-circle-4', 'gfx-stroke-circle-32', 'gfx-stroke-circle-256',
    'gfx-fill-rrect', 'gfx-stroke-rrect', 'gfx-line', 'gfx-stroke-rect', 'gfx-fill-rect', 'gfx-fill-ellipse', 'gfx-stroke-ellipse',
    'gfx-arc-stroke', 'gfx-slice-fill', 'gfx-arc-fill',
    'gfx-polyline', 'gfx-stroke-triangle', 'gfx-slice-stroke', 'gfx-curve', 'star-stroke', 'arc-part-stroke-closed',
    'gfx-fill-path-8', 'gfx-fill-path-24', 'gfx-fill-path-64', 'gfx-fill-path-arcs',
    'arc-fill-32', 'arc-stroke-32', 'arc-part-fill', 'arc-part-stroke', 'ellipse-fill', 'rrect-shape', 'line-shape', 'images'
];

//  Scenarios named on the command line are run on their own,
//  and the results are not saved.
var chosen = process.argv.slice(2);

if (chosen.length) { scenarios = chosen; }

function run (scenario, extra)
{
    var args = [ '--expose-gc', '--max-semi-space-size=128', '--max-old-space-size=2048', path.join(__dirname, 'bench.js'), scenario ].concat(extra);
    var out = cp.execFileSync('node', args, { encoding: 'utf8', timeout: 120000, stdio: [ 'ignore', 'pipe', 'ignore' ] });
    var lines = out.trim().split('\n');

    return JSON.parse(lines[lines.length - 1]);
}

var rows = [];

scenarios.forEach(function (scenario)
{
    var row = { scenario: scenario };

    [ [ 'old', [ '--no-sdf' ] ], [ 'sdf', [] ] ].forEach(function (mode)
    {
        var timed = run(scenario, mode[1]);
        var geom = run(scenario, mode[1].concat([ '--geometry' ]));

        row[mode[0]] = {
            render: timed.render.median,
            allocKB: timed.allocKBPerFrame,
            drawCalls: timed.drawCalls,
            triangles: geom.geometry ? geom.geometry.vertices / 3 : null,
            bytes: geom.geometry ? geom.geometry.uploadBytes : null
        };
    });

    rows.push(row);

    console.log(
        scenario.padEnd(24) +
        ' render ms ' + row.old.render.toFixed(3).padStart(7) + ' -> ' + row.sdf.render.toFixed(3).padStart(7) +
        '   draws ' + String(row.old.drawCalls).padStart(3) + ' -> ' + String(row.sdf.drawCalls).padStart(3) +
        '   garbage KB ' + row.old.allocKB.toFixed(0).padStart(6) + ' -> ' + row.sdf.allocKB.toFixed(0).padStart(6) +
        '   triangles ' + String(row.old.triangles).padStart(7) + ' -> ' + String(row.sdf.triangles).padStart(6) +
        '   upload KB ' + (row.old.bytes / 1024).toFixed(0).padStart(6) + ' -> ' + (row.sdf.bytes / 1024).toFixed(0).padStart(5)
    );
});

require('fs').writeFileSync(path.join(__dirname, 'out', (chosen.length) ? 'bench-chosen.json' : 'bench.json'), JSON.stringify(rows, null, 1));
