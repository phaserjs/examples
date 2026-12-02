class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Interactive Shapes & Live Stroke / Fill Tweens', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const specs = [
            { shape: this.add.circle(175, 285, 62, 0xff5566), name: 'Circle' },
            { shape: this.add.rectangle(335, 285, 118, 118, 0x44bbff), name: 'Rectangle' },
            { shape: this.add.star(495, 285, 5, 30, 66, 0xffcc33), name: 'Star' },
            { shape: this.add.triangle(655, 285, 0, 110, 58, 0, 116, 110, 0x55dd77), name: 'Triangle' }
        ];

        this.info = this.add.text(400, 510, 'Hover or click any Shape Game Object', {
            fontFamily: 'Arial',
            fontSize: '19px',
            color: '#ffee88'
        }).setOrigin(0.5);

        for (const item of specs)
        {
            const s = item.shape;
            s.setStrokeStyle(4, 0xffffff, 0.8);
            s.setInteractive({ useHandCursor: true });

            this.add.text(s.x, 405, item.name, {
                fontFamily: 'Arial',
                fontSize: '16px',
                color: '#e0e8ff'
            }).setOrigin(0.5);

            s.on('pointerover', () =>
            {
                s.setStrokeStyle(6, 0xffee55, 1);
                this.tweens.add({ targets: s, scale: 1.16, duration: 130, ease: 'Back.easeOut' });
                this.info.setText(`Hovering: ${item.name} Shape`);
            });

            s.on('pointerout', () =>
            {
                s.setStrokeStyle(4, 0xffffff, 0.8);
                this.tweens.add({ targets: s, scale: 1, duration: 150, ease: 'Quad.easeOut' });
            });

            s.on('pointerdown', () =>
            {
                const randomColor = Phaser.Display.Color.HSVToRGB(Math.random(), 0.75, 1).color;
                s.setFillStyle(randomColor);
                this.tweens.add({ targets: s, angle: s.angle + 90, duration: 280, ease: 'Back.easeOut' });
                this.info.setText(`Clicked ${item.name} -> setFillStyle(0x${randomColor.toString(16).padStart(6, '0')})`);
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
