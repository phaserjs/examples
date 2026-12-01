//  #7252: A body resting on a tile should stay at a whole pixel position, so it doesn't jitter
//  by 1px with pixelArt. The player lands on the tiles at y = 64 and then stands still. The text
//  shows the distinct body and sprite y values seen while standing, which should be one each.

class Example extends Phaser.Scene
{
    bodyY = new Set();
    spriteY = new Set();
    frames = 0;

    create ()
    {
        //  A 2 tile tileset: empty and solid
        const tiles = this.textures.createCanvas('tiles', 32, 16);
        const ctx = tiles.getContext();

        ctx.fillStyle = '#4488ff';
        ctx.fillRect(16, 0, 16, 16);
        tiles.refresh();

        const player = this.add.graphics();

        player.fillStyle(0xffcc00);
        player.fillRect(0, 0, 12, 14);
        player.generateTexture('player', 12, 14);
        player.destroy();

        //  20 x 15 map, with a floor on row 4 (y = 64) and row 14
        const data = [];

        for (let y = 0; y < 15; y++)
        {
            const row = [];

            for (let x = 0; x < 20; x++)
            {
                row.push((y === 4 && x < 10) || y === 14 ? 1 : 0);
            }

            data.push(row);
        }

        const map = this.make.tilemap({ data, tileWidth: 16, tileHeight: 16 });
        const tileset = map.addTilesetImage('tiles');
        const layer = map.createLayer(0, tileset, 0, 0);

        layer.setCollision(1);

        this.player = this.physics.add.sprite(80, 20, 'player');

        this.physics.add.collider(this.player, layer);

        this.text = this.add.text(4, 100, '', { fontSize: '8px' });
    }

    update ()
    {
        const body = this.player.body;

        //  Record the positions once the player has landed and settled
        if (body.blocked.down && this.frames++ > 30)
        {
            this.bodyY.add(body.y);
            this.spriteY.add(this.player.y);
        }

        this.text.setText([
            `body.y values: ${[ ...this.bodyY ].join(', ')}`,
            `sprite.y values: ${[ ...this.spriteY ].join(', ')}`
        ]);

        window.subpixelResult = { body: [ ...this.bodyY ], sprite: [ ...this.spriteY ] };
    }
}

const config = {
    type: Phaser.AUTO,
    width: 320,
    height: 240,
    pixelArt: true,
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 800 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
