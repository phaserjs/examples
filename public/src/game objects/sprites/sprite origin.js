class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Sprite Origin & Pivot Points', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const configs = [
            { x: 140, y: 260, ox: 0, oy: 0, label: 'Origin (0, 0)\nTop-Left' },
            { x: 315, y: 260, ox: 0.5, oy: 0.5, label: 'Origin (0.5, 0.5)\nCenter (Default)' },
            { x: 490, y: 260, ox: 1, oy: 1, label: 'Origin (1, 1)\nBottom-Right' },
            { x: 665, y: 260, ox: 0.5, oy: 1, label: 'Origin (0.5, 1)\nBottom-Center' }
        ];

        this.sprites = [];

        const markerGraphics = this.add.graphics();

        for (const cfg of configs)
        {
            //  Draw a faint guide ring around the pivot
            markerGraphics.lineStyle(1, 0xffffff, 0.25);
            markerGraphics.strokeCircle(cfg.x, cfg.y, 48);

            const sprite = this.add.sprite(cfg.x, cfg.y, 'ship')
                .setScale(2.5)
                .setOrigin(cfg.ox, cfg.oy);

            this.sprites.push(sprite);

            //  Draw a bright crosshair right on the sprite's (x, y) pivot
            markerGraphics.lineStyle(2, 0xffdd44, 1);
            markerGraphics.lineBetween(cfg.x - 10, cfg.y, cfg.x + 10, cfg.y);
            markerGraphics.lineBetween(cfg.x, cfg.y - 10, cfg.x, cfg.y + 10);
            markerGraphics.fillStyle(0xff4466, 1);
            markerGraphics.fillCircle(cfg.x, cfg.y, 4);

            this.add.text(cfg.x, 420, cfg.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#d8e8ff',
                align: 'center'
            }).setOrigin(0.5);
        }

        //  Keep the crosshairs visible on top of the rotating sprites
        markerGraphics.setDepth(10);

        this.add.text(400, 540, 'Each sprite rotates around its own (x, y) pivot marked in gold', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#aaaaaa'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        for (const sprite of this.sprites)
        {
            sprite.rotation += 0.0014 * delta;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1a2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
