class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.gridSize = 48;

        //  Draw alignment grid
        const g = this.add.graphics();
        g.lineStyle(1, 0x2b4162, 0.8);
        for (let x = 0; x <= 800; x += this.gridSize) g.lineBetween(x, 0, x, 600);
        for (let y = 0; y <= 600; y += this.gridSize) g.lineBetween(0, y, 800, y);

        this.add.rectangle(400, 26, 800, 52, 0x0b1220, 0.9);
        this.add.text(400, 26, 'Phaser.Math.Snap.To() — Grid-Snapped Tile Builder', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Ghost cursor preview snapped to the 48x48 grid
        this.ghost = this.add.image(384, 288, 'crate')
            .setDisplaySize(this.gridSize, this.gridSize)
            .setAlpha(0.55)
            .setTint(0x66eeff)
            .setDepth(10);

        this.ghostOutline = this.add.rectangle(384, 288, this.gridSize, this.gridSize)
            .setStrokeStyle(3, 0xffee55)
            .setDepth(11);

        //  Pre-place a small sample fort so the grid alignment is immediately clear
        const preset = [ [ 5, 6 ], [ 6, 6 ], [ 7, 6 ], [ 8, 6 ], [ 9, 6 ], [ 6, 5 ], [ 8, 5 ], [ 7, 4 ] ];
        for (const [ cx, cy ] of preset)
        {
            this.add.image(cx * this.gridSize + 24, cy * this.gridSize + 24, 'crate')
                .setDisplaySize(this.gridSize, this.gridSize);
        }

        this.hud = this.add.text(400, 570, 'Move pointer to snap to 48px grid — click to place a crate', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88',
            backgroundColor: '#0b1220dd',
            padding: { x: 12, y: 6 }
        }).setOrigin(0.5).setDepth(20);

        this.input.on('pointermove', (p) =>
        {
            const sx = Phaser.Math.Snap.Floor(p.x, this.gridSize) + this.gridSize / 2;
            const sy = Phaser.Math.Snap.Floor(p.y, this.gridSize) + this.gridSize / 2;

            this.ghost.setPosition(sx, sy);
            this.ghostOutline.setPosition(sx, sy);
            this.hud.setText(
                `Raw: (${Math.round(p.x)}, ${Math.round(p.y)})  ->  Snap.Floor(48): (${sx}, ${sy})  —  Click to place`
            );
        });

        this.input.on('pointerdown', (p) =>
        {
            const sx = Phaser.Math.Snap.Floor(p.x, this.gridSize) + this.gridSize / 2;
            const sy = Phaser.Math.Snap.Floor(p.y, this.gridSize) + this.gridSize / 2;

            const block = this.add.image(sx, sy, 'crate').setDisplaySize(this.gridSize, this.gridSize);
            this.tweens.add({ targets: block, scale: { from: 0.4, to: block.scaleX }, duration: 160, ease: 'Back.easeOut' });
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
