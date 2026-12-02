class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Grid Shape Tactical Board & Cell Hover', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const cols = 10;
        const rows = 7;
        const cellSize = 60;
        const gridW = cols * cellSize;
        const gridH = rows * cellSize;
        const left = 400 - gridW / 2;
        const top = 310 - gridH / 2;

        //  Built-in Grid Shape with alternating cell fill & crisp grid lines
        this.grid = this.add.grid(
            400,
            310,
            gridW,
            gridH,
            cellSize,
            cellSize,
            0x16263d,
            0.9,
            0x4a78a8,
            0.8
        ).setAltFillStyle(0x1e3352, 0.9);

        //  Hover highlight rectangle snapped to grid cell
        this.highlight = this.add.rectangle(left + cellSize * 4.5, top + cellSize * 3.5, cellSize - 4, cellSize - 4, 0x44ccff, 0.35)
            .setStrokeStyle(3, 0x88eeff);

        //  Place a few sample painted tiles
        this.painted = new Map();
        this.toggleCell(left, top, cellSize, 2, 2);
        this.toggleCell(left, top, cellSize, 3, 2);
        this.toggleCell(left, top, cellSize, 6, 4);
        this.toggleCell(left, top, cellSize, 7, 4);

        this.coordText = this.add.text(400, 560, 'Cell: (4, 3)  —  Move pointer to highlight, click to toggle tiles', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            const col = Math.floor((pointer.x - left) / cellSize);
            const row = Math.floor((pointer.y - top) / cellSize);

            if (col >= 0 && col < cols && row >= 0 && row < rows)
            {
                this.highlight.setVisible(true);
                this.highlight.setPosition(left + (col + 0.5) * cellSize, top + (row + 0.5) * cellSize);
                this.coordText.setText(`Cell: (${col}, ${row})  —  Click to place/remove tile`);
            }
            else
            {
                this.highlight.setVisible(false);
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            const col = Math.floor((pointer.x - left) / cellSize);
            const row = Math.floor((pointer.y - top) / cellSize);

            if (col >= 0 && col < cols && row >= 0 && row < rows)
            {
                this.toggleCell(left, top, cellSize, col, row);
            }
        });
    }

    toggleCell (left, top, cellSize, col, row)
    {
        const key = `${col},${row}`;
        if (this.painted.has(key))
        {
            this.painted.get(key).destroy();
            this.painted.delete(key);
        }
        else
        {
            const tile = this.add.rectangle(
                left + (col + 0.5) * cellSize,
                top + (row + 0.5) * cellSize,
                cellSize - 10,
                cellSize - 10,
                0xffaa33,
                0.85
            ).setStrokeStyle(2, 0xffee99);
            this.painted.set(key, tile);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#091020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
