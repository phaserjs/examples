//  A Tilemap GPU Layer draws flipped tiles without taking any pixels from the tiles next to them in the tileset.
//  Every cell of this layer is the same tile, a blue square, flipped a different way in each quarter of the screen.
//  In the tileset, it has an orange tile above it and a green tile to its right, which the layer never uses,
//  so an orange or green pixel on the screen would be one taken from outside the tile.
//  The camera creeps through fractions of a pixel, which is when the edge of a tile lands in the middle of a pixel.
//  The text counts the orange and green pixels seen, which should stay at 0.
//  Based on an example by @moufmouf.

const TILE = 32;
const COLS = 25;
const ROWS = 19;

class Example extends Phaser.Scene
{
    step = 0;
    checks = 0;
    strays = 0;
    text;

    create ()
    {
        this.makeTileset();

        //  Every cell is tile 2, the blue one, in the bottom left of the tileset
        const data = [];

        for (let y = 0; y < ROWS; y++)
        {
            data.push(new Array(COLS).fill(2));
        }

        const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
        const tileset = map.addTilesetImage('fliptiles');

        //  One quarter for each way of flipping it
        map.forEachTile(tile =>
        {
            tile.flipX = (tile.x >= COLS / 2);
            tile.flipY = (tile.y >= ROWS / 2);
        });

        map.createLayer(0, tileset, 0, 0, true);

        const style = { fontSize: '14px', backgroundColor: '#000000cc', padding: { x: 4, y: 4 } };

        //  The flipped quarters start at column 13 and row 10
        this.add.text(8, 40, 'not flipped', style).setScrollFactor(0);
        this.add.text(424, 40, 'flipX', style).setScrollFactor(0);
        this.add.text(8, 328, 'flipY', style).setScrollFactor(0);
        this.add.text(424, 328, 'flipX and flipY', style).setScrollFactor(0);

        this.text = this.add.text(8, 8, '', style).setScrollFactor(0);
    }

    update ()
    {
        //  Move the camera by 1/32 of a pixel every 16 frames, over one whole pixel
        this.step = (this.step + 1) % 512;

        const offset = 0.5 + Math.floor(this.step / 16) / 32;

        this.cameras.main.setScroll(offset, offset);

        //  Look for orange and green pixels in every 30th frame
        if (this.step % 30 === 0)
        {
            this.renderer.snapshotArea(0, 64, 800, 536, image => this.count(image));
        }
    }

    count (image)
    {
        const canvas = document.createElement('canvas');

        canvas.width = image.width;
        canvas.height = image.height;

        const context = canvas.getContext('2d');

        context.drawImage(image, 0, 0);

        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;

        for (let i = 0; i < pixels.length; i += 4)
        {
            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];

            const orange = (r > 180 && g > 100 && g < 170 && b < 80);
            const green = (g > 130 && r < 100 && b < 100);

            if (orange || green)
            {
                this.strays++;
            }
        }

        this.checks++;

        this.text.setText(`Frames checked: ${this.checks}. Orange or green pixels seen: ${this.strays} (should be 0)`);
    }

    makeTileset ()
    {
        //  A tileset of 2 by 2 tiles. The layer only uses tile 2, in the bottom left.
        //  Tile 0, above it, is orange, and tile 3, to its right, is green.
        const graphics = this.make.graphics({}, false);

        graphics.fillStyle(0xe08a2e).fillRect(0, 0, TILE, TILE);
        graphics.fillStyle(0xd13fb0).fillRect(TILE, 0, TILE, TILE);
        graphics.fillStyle(0x3fa34d).fillRect(TILE, TILE, TILE, TILE);

        //  Tile 2: a blue checkerboard, with a bar along its top and down its left, so each way of flipping it looks different
        graphics.fillStyle(0x2b3f6b).fillRect(0, TILE, TILE, TILE);
        graphics.fillStyle(0x33497a);

        for (let y = 0; y < TILE; y += 8)
        {
            for (let x = 0; x < TILE; x += 8)
            {
                if ((x + y) % 16 === 0)
                {
                    graphics.fillRect(x, TILE + y, 8, 8);
                }
            }
        }

        graphics.fillStyle(0x9fd0ff).fillRect(3, TILE + 3, 16, 5);
        graphics.fillStyle(0xf2f2f2).fillRect(3, TILE + 3, 5, 12);

        graphics.generateTexture('fliptiles', TILE * 2, TILE * 2);
        graphics.destroy();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    render: {
        antialias: false,
        roundPixels: false
    },
    scene: Example
};

const game = new Phaser.Game(config);
