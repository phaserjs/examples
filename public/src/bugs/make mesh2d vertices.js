//  this.make.mesh2d now gives the Mesh2D the vertices and indices of its config, so the right square, made with
//  this.make.mesh2d, should look the same as the left one, made with this.add.mesh2d. Before the fix, the Creator
//  picked one random number from each array, so the Mesh2D held a number where it needed an array, had no
//  triangles, and nothing was drawn on the right.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
    }

    create ()
    {
        //  x, y, u, v for each corner of a 240 x 240 square
        const vertices = [
            0, 0, 0, 0,
            240, 0, 1, 0,
            240, 240, 1, 1,
            0, 240, 0, 1
        ];

        //  a, b, c, page for each triangle
        const indices = [
            0, 1, 2, 0,
            0, 2, 3, 0
        ];

        const added = this.add.mesh2d(100, 200, 'grid', vertices, indices);

        const made = this.make.mesh2d({ x: 460, y: 200, key: 'grid', vertices, indices });

        this.add.text(100, 170, 'this.add.mesh2d', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(460, 170, 'this.make.mesh2d', { fontFamily: 'Courier', fontSize: '14px' });

        const sameArray = (a, b) => Array.isArray(a) && a.length === b.length && a.every((value, i) => value === b[i]);

        const checks = [
            { label: `vertices is the array of 16 numbers (got ${Array.isArray(made.vertices) ? `an array of ${made.vertices.length}` : made.vertices})`, pass: sameArray(made.vertices, vertices) },
            { label: `indices is the array of 8 numbers (got ${Array.isArray(made.indices) ? `an array of ${made.indices.length}` : made.indices})`, pass: sameArray(made.indices, indices) },
            { label: 'same vertices and indices as this.add.mesh2d', pass: sameArray(made.vertices, added.vertices) && sameArray(made.indices, added.indices) }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
