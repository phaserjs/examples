//  #7440: On hexagonal maps Tiled rotates tiles in steps of 60 degrees. The anti-diagonal flag is a 60 degree
//  clockwise rotation, and the 0x10000000 flag a 120 degree clockwise rotation. Flips are applied before the rotation.
//  Each tile has an arrow with a dot on its right. Top row: 0, 60, 120 and 180 degrees. Bottom row: flipped
//  horizontally (dot on the left), flipped vertically, flipped horizontally then rotated 60 degrees, and flipped
//  both ways then rotated 120 degrees. Before, a map with the 120 degree flag threw an error when it loaded,
//  and the anti-diagonal flag was drawn as a 90 degree rotation.

const H = 0x80000000;
const V = 0x40000000;
const D = 0x20000000;
const R = 0x10000000;

class Example extends Phaser.Scene
{
    create ()
    {
        //  A pointy topped hexagon with an arrow pointing up, and a dot on the right of the arrow
        const size = 32;
        const width = 56;
        const height = 64;

        const graphics = this.make.graphics();

        const points = [];

        for (let i = 0; i < 6; i++)
        {
            const angle = Phaser.Math.DegToRad(60 * i - 90);

            points.push(new Phaser.Math.Vector2(width / 2 + size * Math.cos(angle), height / 2 + size * Math.sin(angle)));
        }

        graphics.fillStyle(0x2d6a4f);
        graphics.fillPoints(points, true);
        graphics.lineStyle(2, 0x95d5b2);
        graphics.strokePoints(points, true);
        graphics.fillStyle(0xffffff);
        graphics.fillTriangle(width / 2, 10, width / 2 - 10, 26, width / 2 + 10, 26);
        graphics.fillRect(width / 2 - 3, 26, 6, 24);
        graphics.fillStyle(0xffd166);
        graphics.fillCircle(width / 2 + 12, 44, 5);
        graphics.generateTexture('hexarrow', width, height);
        graphics.destroy();

        const tiles = [
            { gid: 1, label: '0', rotation: 0, flipX: false, flipY: false },
            { gid: 1 | D, label: '60', rotation: 60, flipX: false, flipY: false },
            { gid: 1 | R, label: '120', rotation: 120, flipX: false, flipY: false },
            { gid: 1 | D | R, label: '180', rotation: 180, flipX: false, flipY: false },
            { gid: 1 | H, label: 'flip x', rotation: 0, flipX: true, flipY: false },
            { gid: 1 | V, label: 'flip y', rotation: 0, flipX: false, flipY: true },
            { gid: 1 | H | D, label: 'flip x, 60', rotation: 60, flipX: true, flipY: false },
            { gid: 1 | H | V | R, label: 'flip x y, 120', rotation: 120, flipX: true, flipY: true }
        ];

        //  Tiled stores the GIDs as unsigned numbers
        const data = tiles.map(tile => tile.gid >>> 0);

        this.cache.tilemap.add('hexmap', {
            format: Phaser.Tilemaps.Formats.TILED_JSON,
            data: {
                width: 4, height: 2, tilewidth: width, tileheight: height, orientation: 'hexagonal',
                hexsidelength: size, staggeraxis: 'y', staggerindex: 'odd', renderorder: 'right-down',
                version: '1.10', tiledversion: '1.10.2', type: 'map', infinite: false, nextlayerid: 2, nextobjectid: 1,
                layers: [
                    { id: 1, type: 'tilelayer', name: 'hexes', width: 4, height: 2, data, opacity: 1, visible: true, x: 0, y: 0 }
                ],
                tilesets: [
                    { name: 'arrows', firstgid: 1, image: 'hexarrow.png', imagewidth: width, imageheight: height, tilewidth: width, tileheight: height, columns: 1, tilecount: 1, margin: 0, spacing: 0 }
                ]
            }
        });

        const map = this.make.tilemap({ key: 'hexmap' });
        const tileset = map.addTilesetImage('arrows', 'hexarrow');
        const layer = map.createLayer('hexes', tileset, 200, 80);

        layer.setScale(2);

        const results = [];

        tiles.forEach((expected, i) =>
        {
            const tile = layer.getTileAt(i % 4, Math.floor(i / 4));
            const rotation = Math.round(Phaser.Math.RadToDeg(tile.rotation));
            const pass = rotation === expected.rotation && tile.flipX === expected.flipX && tile.flipY === expected.flipY;

            results.push(`${pass ? 'PASS' : 'FAIL'}: ${expected.label.padEnd(13)} rotation ${rotation}, flipX ${tile.flipX}, flipY ${tile.flipY}`);
        });

        this.add.text(10, 360, results.join('\n'), { fontFamily: 'Courier', fontSize: '16px' });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1b263b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
