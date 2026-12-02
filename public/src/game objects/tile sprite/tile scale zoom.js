class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('starfield', 'assets/skies/deep-space.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'starfield').setAlpha(0.5);

        this.add.text(400, 32, 'TileSprite tileScaleX & tileScaleY Zoom', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Left panel: uniform zoom inside fixed 300x300 TileSprite bounds
        this.uniformTile = this.add.tileSprite(215, 310, 300, 300, 'crate');
        this.add.rectangle(215, 310, 300, 300).setStrokeStyle(3, 0x55ccff);
        this.uniformText = this.add.text(215, 495, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#99ddff',
            align: 'center'
        }).setOrigin(0.5);

        //  Right panel: independent X and Y tile scaling
        this.stretchTile = this.add.tileSprite(585, 310, 300, 300, 'crate');
        this.add.rectangle(585, 310, 300, 300).setStrokeStyle(3, 0xffaa44);
        this.stretchText = this.add.text(585, 495, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffcc88',
            align: 'center'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const s = 1.0 + Math.sin(time * 0.002) * 0.55;
        this.uniformTile.setTileScale(s, s);
        this.uniformTile.tilePositionX += 0.8;
        this.uniformText.setText(`Uniform setTileScale\n(${s.toFixed(2)}, ${s.toFixed(2)})`);

        const sx = 1.0 + Math.sin(time * 0.0025) * 0.5;
        const sy = 1.0 + Math.cos(time * 0.0025) * 0.5;
        this.stretchTile.setTileScale(sx, sy);
        this.stretchTile.tilePositionY += 0.8;
        this.stretchText.setText(`Independent X / Y\n(${sx.toFixed(2)}, ${sy.toFixed(2)})`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
