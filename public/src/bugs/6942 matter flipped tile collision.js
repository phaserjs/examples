//  #6942: Tiles which are flipped or rotated in Tiled, and have collision shapes,
//  should get Matter bodies which are flipped and rotated with them.
//  Each row has the same tile five times: as it is, flipped horizontally, flipped
//  vertically, rotated 90 degrees, and rotated 180 degrees. Click to drop balls.

const FLIP_H = 0x80000000;
const FLIP_V = 0x40000000;
const FLIP_D = 0x20000000;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('balls', 'assets/sprites/balls.png', { frameWidth: 17, frameHeight: 17 });
        this.load.tilemapTiledJSON('map', 'assets/tilemaps/maps/tileset-collision-shapes-automated-test.json');
        this.load.image('kenny_platformer_64x64', 'assets/tilemaps/tiles/kenny_platformer_64x64.png');
    }

    create ()
    {
        //  The map is 5 tiles wide, and each row has one tile, with collision shapes.
        //  Flip and rotate the tiles in each row, as Tiled does, with the flags of their gids.
        const data = this.cache.tilemap.get('map').data;
        const tiles = data.layers[0].data;
        const flags = [ 0, FLIP_H, FLIP_V, FLIP_D | FLIP_H, FLIP_H | FLIP_V ];

        for (let i = 0; i < tiles.length; i++)
        {
            const gid = tiles[i] & 0x1fffffff;

            tiles[i] = (gid | flags[i % 5]) >>> 0;
        }

        const map = this.make.tilemap({ key: 'map' });
        const tileset = map.addTilesetImage('kenny_platformer_64x64');
        const layer = map.createLayer(0, tileset, 0, 0);

        map.setCollisionByExclusion([ -1, 0 ]);

        this.matter.world.convertTilemapLayer(layer);

        this.input.on('pointerdown', (pointer) =>
        {
            for (let i = 0; i < 4; i++)
            {
                const x = pointer.worldX + Phaser.Math.RND.integerInRange(-5, 5);
                const y = pointer.worldY + Phaser.Math.RND.integerInRange(-5, 5);

                this.matter.add.image(x, y, 'balls', Phaser.Math.RND.integerInRange(0, 5), { restitution: 0.5 });
            }
        });

        this.add.text(330, 10, 'Each row: the tile as it is,\nflipped H, flipped V,\nrotated 90 and 180.\n\nThe Matter outlines should\nmatch the tiles.\n\nClick to drop balls.', { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 640,
    height: 400,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 },
            debug: true
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
