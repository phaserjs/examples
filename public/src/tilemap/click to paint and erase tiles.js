class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('tiles', 'assets/tilemaps/tiles/drawtiles-spaced.png');
    }

    create ()
    {
        //  Build an editable blank tilemap (25 x 18 tiles of 32x32)
        const map = this.make.tilemap({ tileWidth: 32, tileHeight: 32, width: 25, height: 18 });
        const tileset = map.addTilesetImage('tiles', null, 32, 32, 1, 2);
        this.layer = map.createBlankLayer('world', tileset, 0, 24);

        //  Fill with grass floor tile (index 1) and border walls (index 2)
        this.layer.fill(1);
        this.layer.fill(2, 0, 0, 25, 1);
        this.layer.fill(2, 0, 17, 25, 1);
        this.layer.fill(2, 0, 0, 1, 18);
        this.layer.fill(2, 24, 0, 1, 18);

        //  Draw a starter fortress room in the center
        this.layer.fill(3, 8, 5, 9, 1);
        this.layer.fill(3, 8, 12, 9, 1);
        this.layer.fill(3, 8, 5, 1, 8);
        this.layer.fill(3, 16, 5, 1, 8);
        this.layer.putTileAt(1, 12, 12);

        this.selectedTile = 3;

        //  Hover selector cursor snapped to tilemap cells
        this.marker = this.add.rectangle(0, 0, 32, 32)
            .setOrigin(0)
            .setStrokeStyle(3, 0xffee44);

        this.add.rectangle(400, 14, 800, 28, 0x0b1526, 0.92);
        this.hud = this.add.text(400, 14, 'Left-Click: Paint Tile (putTileAtWorldXY)  |  Right-Click: Erase  |  Keys 1-4: Pick Tile', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.input.mouse.disableContextMenu();

        this.input.keyboard.on('keydown-ONE', () => this.selectedTile = 1);
        this.input.keyboard.on('keydown-TWO', () => this.selectedTile = 2);
        this.input.keyboard.on('keydown-THREE', () => this.selectedTile = 3);
        this.input.keyboard.on('keydown-FOUR', () => this.selectedTile = 4);

        const paintAt = (pointer) =>
        {
            const tile = this.layer.getTileAtWorldXY(pointer.worldX, pointer.worldY, true);
            if (!tile) return;

            if (pointer.rightButtonDown())
            {
                this.layer.removeTileAt(tile.x, tile.y);
            }
            else if (pointer.leftButtonDown())
            {
                this.layer.putTileAt(this.selectedTile, tile.x, tile.y);
            }
        };

        this.input.on('pointermove', (p) =>
        {
            const tx = this.layer.worldToTileX(p.worldX);
            const ty = this.layer.worldToTileY(p.worldY);
            this.marker.setPosition(this.layer.tileToWorldX(tx), this.layer.tileToWorldY(ty));
            paintAt(p);
        });

        this.input.on('pointerdown', paintAt);
        this.marker.setPosition(this.layer.tileToWorldX(12), this.layer.tileToWorldY(8));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121822',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
