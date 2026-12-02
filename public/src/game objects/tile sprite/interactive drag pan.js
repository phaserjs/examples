class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('starfield', 'assets/skies/deep-space.jpg');
        this.load.image('stars', 'assets/skies/starfield.png');
    }

    create ()
    {
        //  Two seamless space TileSprites that pan infinitely when dragged
        this.farLayer = this.add.tileSprite(400, 300, 800, 600, 'starfield');
        this.nearLayer = this.add.tileSprite(400, 300, 800, 600, 'stars')
            .setBlendMode(Phaser.BlendModes.ADD)
            .setAlpha(0.75);

        this.add.text(400, 32, 'Interactive Drag-to-Pan Infinite TileSprite', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.coordText = this.add.text(400, 560, 'Drag anywhere to pan (with momentum inertia)', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ddff'
        }).setOrigin(0.5);

        this.vx = 1.4;
        this.vy = 0.6;
        this.dragging = false;

        this.input.on('pointerdown', () =>
        {
            this.dragging = true;
            this.vx = 0;
            this.vy = 0;
        });

        this.input.on('pointerup', () =>
        {
            this.dragging = false;
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (!this.dragging)
            {
                return;
            }

            const dx = pointer.x - pointer.prevPosition.x;
            const dy = pointer.y - pointer.prevPosition.y;

            this.farLayer.tilePositionX -= dx * 0.5;
            this.farLayer.tilePositionY -= dy * 0.5;

            this.nearLayer.tilePositionX -= dx;
            this.nearLayer.tilePositionY -= dy;

            this.vx = -dx;
            this.vy = -dy;
        });
    }

    update ()
    {
        if (!this.dragging)
        {
            this.farLayer.tilePositionX += this.vx * 0.5;
            this.farLayer.tilePositionY += this.vy * 0.5;

            this.nearLayer.tilePositionX += this.vx;
            this.nearLayer.tilePositionY += this.vy;

            //  Smooth inertia decay down to a gentle drift
            this.vx *= 0.96;
            this.vy *= 0.96;
        }

        this.coordText.setText(
            `tilePosition: (${Math.round(this.nearLayer.tilePositionX)}, ${Math.round(this.nearLayer.tilePositionY)})  —  Drag anywhere to pan`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
