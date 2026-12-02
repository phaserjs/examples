class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('nebula', 'assets/skies/deep-space.jpg');
        this.load.image('crate', 'assets/sprites/crate32.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'TileSprite tileRotation (Rotate Texture Inside Fixed Bounds)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left: rotating deep-space texture inside a stationary rectangle
        this.spaceTile = this.add.tileSprite(220, 310, 300, 300, 'nebula');
        this.add.rectangle(220, 310, 300, 300).setStrokeStyle(2, 0x66aaff);
        this.add.text(220, 490, 'Space Nebula\ntileRotation += 0.01', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaddff',
            align: 'center'
        }).setOrigin(0.5);

        //  Right: rotating + scrolling tiled pattern inside a stationary frame
        this.gridTile = this.add.tileSprite(580, 310, 300, 300, 'crate').setTileScale(1.25);
        this.add.rectangle(580, 310, 300, 300).setStrokeStyle(2, 0xffcc55);
        this.add.text(580, 490, 'Tiled Crates\ntileRotation + tilePosition', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee99',
            align: 'center'
        }).setOrigin(0.5);

        this.angleText = this.add.text(400, 558, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#cccccc'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        this.spaceTile.tileRotation += 0.45 * dt;
        this.gridTile.tileRotation -= 0.65 * dt;
        this.gridTile.tilePositionX += 35 * dt;

        this.angleText.setText(
            `Left tileRotation: ${this.spaceTile.tileRotation.toFixed(2)} rad  |  Right tileRotation: ${this.gridTile.tileRotation.toFixed(2)} rad`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
