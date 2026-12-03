//  #7021: A Tileset is a grid of tiles over one image, so it can't use the frames of a
//  multiatlas, which are packed across several images. Instead, stamp the frames you need
//  into a grid on a Dynamic Texture, and use that as the image of the Tileset.
//  The frames here come from three different images of the multiatlas.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.multiatlas('atlas', 'assets/atlas/tp3-multi-atlas.json', 'assets/atlas');
    }

    create ()
    {
        const frames = [
            'a', 'b', 'cokecan', 'copy-that-floppy',
            'block', 'wizball', 'mushroom2', 'ship',
            'spinObj_01', 'interference_tunnel', 'dragonwiz', 'shocktroopers-toy'
        ];

        const tileSize = 64;
        const columns = 4;
        const rows = Math.ceil(frames.length / columns);

        //  Stamp each frame into its own cell of the grid, scaled to fit the cell.
        const tiles = this.textures.addDynamicTexture('tiles', columns * tileSize, rows * tileSize);

        frames.forEach((name, i) =>
        {
            const frame = this.textures.getFrame('atlas', name);
            const scale = Math.min(tileSize / frame.realWidth, tileSize / frame.realHeight);

            const x = (i % columns) * tileSize + tileSize / 2;
            const y = Math.floor(i / columns) * tileSize + tileSize / 2;

            tiles.stamp('atlas', name, x, y, { scale });
        });

        tiles.render();

        //  The index of a tile is now the index of its frame in the list.
        const map = this.make.tilemap({ width: 12, height: 8, tileWidth: tileSize, tileHeight: tileSize });
        const tileset = map.addTilesetImage('tiles', 'tiles', tileSize, tileSize);
        const layer = map.createBlankLayer('layer', tileset, 16, 72);

        layer.forEachTile(tile =>
        {
            tile.index = Phaser.Math.Between(0, frames.length - 1);
        });

        layer.setScale(0.5);

        //  The Dynamic Texture, with its grid of tiles, for comparison.
        this.add.image(500, 72, 'tiles').setOrigin(0).setScale(0.75);

        this.add.text(16, 16, 'A tilemap layer using frames from three images of a multiatlas,\nstamped into a Dynamic Texture (right).', { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
