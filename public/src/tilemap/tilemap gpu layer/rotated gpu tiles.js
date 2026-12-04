//  A Tilemap GPU Layer draws tiles which have been rotated in Tiled, as a Tilemap Layer does.
//  Tiled keeps the rotation and flip of a tile in the top three bits of its ID.
//  Here one tile, an "F" with a red corner, is drawn in all eight of its orientations:
//  by a Tilemap Layer at the top, and by a Tilemap GPU Layer below it.
//  Every tile in the GPU layer should match the one above it.
//  Based on an example by @moufmouf.

const TILE = 64;

const FLIP_H = 0x80000000;
const FLIP_V = 0x40000000;
const FLIP_D = 0x20000000;

class Example extends Phaser.Scene
{
    create ()
    {
        this.makeTile();

        //  The tile is the first in its tileset, so its ID is 1, plus the flags for each orientation.
        //  Top row: rotated by 0, 90, 180 and 270 degrees. Bottom row: the same, flipped horizontally.
        const id = flags => (1 | flags) >>> 0;

        const data = [
            id(0), id(FLIP_H | FLIP_D), id(FLIP_H | FLIP_V), id(FLIP_V | FLIP_D),
            id(FLIP_H), id(FLIP_H | FLIP_V | FLIP_D), id(FLIP_V), id(FLIP_D)
        ];

        this.cache.tilemap.add('map', { format: Phaser.Tilemaps.Formats.TILED_JSON, data: this.makeTiledMap(data) });

        const x = 272;

        const cpuMap = this.make.tilemap({ key: 'map' });
        const cpuTileset = cpuMap.addTilesetImage('ftile', 'ftile');

        cpuMap.createLayer('orientations', cpuTileset, x, 150);

        const gpuMap = this.make.tilemap({ key: 'map' });
        const gpuTileset = gpuMap.addTilesetImage('ftile', 'ftile');

        gpuMap.createLayer('orientations', gpuTileset, x, 370, true);

        const style = { fontSize: '16px', color: '#88ffdd' };

        this.add.text(x, 120, 'Tilemap Layer', style);
        this.add.text(x, 340, 'Tilemap GPU Layer', style);

        [ '0', '90', '180', '270' ].forEach((angle, i) =>
        {
            this.add.text(x + i * TILE + TILE / 2, 290, `${angle}°`, { fontSize: '14px' }).setOrigin(0.5, 0);
        });

        this.add.text(x - 16, 150 + TILE * 1.5, 'flipped', { fontSize: '14px' }).setOrigin(1, 0.5);
        this.add.text(x - 16, 370 + TILE * 1.5, 'flipped', { fontSize: '14px' }).setOrigin(1, 0.5);

        this.add.text(16, 16, 'One tile in all eight of its orientations, as Tiled rotates and flips it.\nEvery tile in the Tilemap GPU Layer should match the one above it.');
    }

    makeTile ()
    {
        //  An "F" is different every way it's turned or flipped, and the red square marks its top left corner
        const graphics = this.make.graphics({}, false);

        graphics.fillStyle(0xf4f4f4).fillRect(0, 0, TILE, TILE);
        graphics.lineStyle(2, 0xb0b0b0).strokeRect(1, 1, TILE - 2, TILE - 2);

        graphics.fillStyle(0x2e6fdb);
        graphics.fillRect(18, 10, 10, 44);
        graphics.fillRect(18, 10, 30, 10);
        graphics.fillRect(18, 28, 22, 9);

        graphics.fillStyle(0xe23b3b).fillRect(6, 6, 8, 8);

        graphics.generateTexture('ftile', TILE, TILE);
        graphics.destroy();
    }

    makeTiledMap (data)
    {
        return {
            width: 4,
            height: 2,
            tilewidth: TILE,
            tileheight: TILE,
            orientation: 'orthogonal',
            renderorder: 'right-down',
            infinite: false,
            type: 'map',
            layers: [
                { name: 'orientations', type: 'tilelayer', width: 4, height: 2, x: 0, y: 0, opacity: 1, visible: true, data }
            ],
            tilesets: [
                { name: 'ftile', firstgid: 1, tilewidth: TILE, tileheight: TILE, tilecount: 1, columns: 1, image: 'ftile', imagewidth: TILE, imageheight: TILE, margin: 0, spacing: 0 }
            ]
        };
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
