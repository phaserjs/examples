//  A Tilemap GPU Layer can use a tileset whose margin and spacing are different, as a Tilemap Layer can.
//  The margin is a border around the whole tileset image, and the spacing is the gap between one tile and the next.
//  This tileset has a margin of 1 and a spacing of 2, and 32 rows of tiles, each with its number on it, and black gaps between them.
//  Both layers show the tiles from rows 0, 8, 16, 24 and 31 of the tileset, as any mistake in the step from one tile to the next
//  grows with every row. The text says how many pixels of the two layers differ, which should be 0.
//  Based on an example by @moufmouf.

const TILE = 32;
const MARGIN = 1;
const SPACING = 2;
const COLS = 4;
const ROWS = 32;
const SHOWN_ROWS = [ 0, 8, 16, 24, 31 ];

class Example extends Phaser.Scene
{
    create ()
    {
        this.makeTileset();

        //  The tiles from each of the rows shown, in order
        const data = SHOWN_ROWS.map(row => [ 0, 1, 2, 3 ].map(col => row * COLS + col));

        const gpuMap = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
        const gpuTileset = gpuMap.addTilesetImage('sheet', 'sheet', TILE, TILE, MARGIN, SPACING);

        gpuMap.createLayer(0, gpuTileset, 96, 110, true).setScale(2);

        const cpuMap = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
        const cpuTileset = cpuMap.addTilesetImage('sheet', 'sheet', TILE, TILE, MARGIN, SPACING);

        cpuMap.createLayer(0, cpuTileset, 448, 110).setScale(2);

        const style = { fontSize: '16px', color: '#88ffdd' };

        this.add.text(96, 80, 'Tilemap GPU Layer', style);
        this.add.text(448, 80, 'Tilemap Layer', style);

        SHOWN_ROWS.forEach((row, i) =>
        {
            this.add.text(400, 110 + i * TILE * 2 + TILE, `row ${row}`, { fontSize: '14px', color: '#bbbbbb' }).setOrigin(0.5);
        });

        this.add.text(16, 16, `A tileset with a margin of ${MARGIN} and a spacing of ${SPACING}, and ${ROWS} rows of numbered tiles.`);

        const result = this.add.text(16, 450, 'Comparing the two layers...');

        //  Once both layers have been drawn, compare them pixel by pixel
        this.time.delayedCall(200, () =>
        {
            this.renderer.snapshotArea(96, 110, 256, 320, gpuImage =>
            {
                this.renderer.snapshotArea(448, 110, 256, 320, cpuImage =>
                {
                    const differ = this.countDifferences(gpuImage, cpuImage);

                    result.setText(`Pixels which differ between the two layers: ${differ} of ${256 * 320} (should be 0)`);
                });
            });
        });
    }

    countDifferences (imageA, imageB)
    {
        const a = this.getPixels(imageA);
        const b = this.getPixels(imageB);

        let differ = 0;

        for (let i = 0; i < a.length; i += 4)
        {
            if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 30)
            {
                differ++;
            }
        }

        return differ;
    }

    getPixels (image)
    {
        const canvas = document.createElement('canvas');

        canvas.width = image.width;
        canvas.height = image.height;

        const context = canvas.getContext('2d');

        context.drawImage(image, 0, 0);

        return context.getImageData(0, 0, canvas.width, canvas.height).data;
    }

    makeTileset ()
    {
        //  The tileset is drawn into a Dynamic Texture: black, with each tile at its place after the margin and spacing
        const width = MARGIN * 2 + COLS * TILE + (COLS - 1) * SPACING;
        const height = MARGIN * 2 + ROWS * TILE + (ROWS - 1) * SPACING;

        const sheet = this.textures.addDynamicTexture('sheet', width, height);

        sheet.fill(0x000000);

        const graphics = this.make.graphics({}, false);
        const labels = [];

        for (let row = 0; row < ROWS; row++)
        {
            for (let col = 0; col < COLS; col++)
            {
                const index = row * COLS + col;
                const x = MARGIN + col * (TILE + SPACING);
                const y = MARGIN + row * (TILE + SPACING);

                //  Each tile gets a hue a long way from the one before it, so neighbours never look alike
                const color = Phaser.Display.Color.HSVToRGB((index * 0.618034) % 1, 0.85, 0.95).color;

                graphics.fillStyle(color).fillRect(x, y, TILE, TILE);

                labels.push(this.make.text({
                    x: x + TILE / 2,
                    y: y + TILE / 2,
                    text: index,
                    style: { fontSize: '14px', color: '#000000', stroke: '#ffffff', strokeThickness: 3 }
                }, false).setOrigin(0.5));
            }
        }

        //  The Dynamic Texture draws when render is called, so the Graphics and Text can only be destroyed after that
        sheet.draw(graphics).draw(labels).render();

        graphics.destroy();

        labels.forEach(label => label.destroy());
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
