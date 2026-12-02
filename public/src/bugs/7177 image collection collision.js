//  #7177: Tiles from a Tiled image collection tileset keep their collision group and tile properties,
//  so setCollisionFromCollisionGroup and setCollisionByProperty work with them. The ball should land on the blocks.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('block', 'assets/sprites/block.png');
        this.load.image('ball', 'assets/sprites/shinyball.png');
    }

    create ()
    {
        const width = 8;
        const height = 6;
        const data = new Array(width * height).fill(0);

        //  A row of blocks along the bottom of the map
        for (let x = 0; x < width; x++)
        {
            data[(height - 1) * width + x] = 1;
        }

        //  An image collection tileset with one image, which has a collision rectangle and a 'collides' property
        this.cache.tilemap.add('map', {
            format: Phaser.Tilemaps.Formats.TILED_JSON,
            data: {
                width, height, tilewidth: 95, tileheight: 95, orientation: 'orthogonal', renderorder: 'right-down',
                version: '1.10', tiledversion: '1.10.2', type: 'map', infinite: false, nextlayerid: 2, nextobjectid: 1,
                layers: [
                    { id: 1, type: 'tilelayer', name: 'Tile Layer 1', width, height, data, opacity: 1, visible: true, x: 0, y: 0 }
                ],
                tilesets: [
                    {
                        name: 'block', firstgid: 1, columns: 0, margin: 0, spacing: 0, tilecount: 1, tilewidth: 95, tileheight: 95,
                        grid: { height: 1, orientation: 'orthogonal', width: 1 },
                        tiles: [
                            {
                                id: 0, image: 'block.png', imagewidth: 95, imageheight: 95,
                                objectgroup: {
                                    draworder: 'index', id: 2, name: '', opacity: 1, type: 'objectgroup', visible: true, x: 0, y: 0,
                                    objects: [ { id: 1, name: '', type: '', x: 0, y: 0, width: 95, height: 95, rotation: 0, visible: true } ]
                                },
                                properties: [ { name: 'collides', type: 'bool', value: true } ]
                            }
                        ]
                    }
                ]
            }
        });

        const map = this.make.tilemap({ key: 'map' });
        const tiles = map.addTilesetImage('block.png', 'block');
        const layer = map.createLayer('Tile Layer 1', tiles);

        layer.setCollisionFromCollisionGroup();

        const ball = this.physics.add.image(400, 100, 'ball');

        this.physics.add.collider(ball, layer);

        const tile = layer.getTileAt(0, height - 1);

        const results = [
            `${tile.collides ? 'PASS' : 'FAIL'}: setCollisionFromCollisionGroup made the tile collide`,
            `${tile.properties.collides === true ? 'PASS' : 'FAIL'}: the tile has its 'collides' property`
        ];

        this.add.text(10, 10, results.join('\n'));

        window.auditResults = results;
        window.ball = ball;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 300 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
