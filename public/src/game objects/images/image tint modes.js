class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('elephant', 'assets/sprites/elephant.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Image Tint Modes (Phaser 4)', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const modes = [
            { name: 'Original', mode: null, tint: null },
            { name: 'MULTIPLY', mode: Phaser.TintModes.MULTIPLY, tint: 0xff9933 },
            { name: 'FILL', mode: Phaser.TintModes.FILL, tint: 0x33ffcc },
            { name: 'ADD', mode: Phaser.TintModes.ADD, tint: 0x6644ff },
            { name: 'SCREEN', mode: Phaser.TintModes.SCREEN, tint: 0xff4499 },
            { name: 'OVERLAY', mode: Phaser.TintModes.OVERLAY, tint: 0xffdd33 }
        ];

        modes.forEach((m, i) =>
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = 180 + col * 220;
            const y = 195 + row * 220;

            const img = this.add.image(x, y, 'elephant').setScale(1.3);

            if (m.mode !== null)
            {
                img.setTint(m.tint).setTintMode(m.mode);
            }

            this.add.text(x, y + 86, m.name, {
                fontFamily: 'Arial',
                fontSize: '16px',
                color: '#ffffff'
            }).setOrigin(0.5);
        });

        this.add.text(400, 558, 'Phaser 4 supports MULTIPLY, FILL, ADD, SCREEN, OVERLAY, and HARD_LIGHT tint modes', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
