class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('spaceman', 'assets/sprites/exocet_spaceman.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Phaser 4 Sprite Tint Modes', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const modes = [
            { name: 'MULTIPLY (Default)', mode: Phaser.TintModes.MULTIPLY },
            { name: 'FILL (Solid Silhouette)', mode: Phaser.TintModes.FILL },
            { name: 'ADD (Brighten)', mode: Phaser.TintModes.ADD },
            { name: 'SCREEN', mode: Phaser.TintModes.SCREEN },
            { name: 'OVERLAY', mode: Phaser.TintModes.OVERLAY },
            { name: 'HARD_LIGHT', mode: Phaser.TintModes.HARD_LIGHT }
        ];

        this.palette = [
            { hex: 0xff5533, label: '0xff5533 (Orange-Red)' },
            { hex: 0x33ddff, label: '0x33ddff (Cyan)' },
            { hex: 0xffe044, label: '0xffe044 (Gold)' },
            { hex: 0xffffff, label: '0xffffff (White)' },
            { hex: 0xaa44ff, label: '0xaa44ff (Violet)' }
        ];
        this.colorIndex = 0;

        this.sprites = [];

        modes.forEach((entry, i) =>
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const x = 175 + col * 225;
            const y = 180 + row * 230;

            const sprite = this.add.sprite(x, y, 'spaceman')
                .setScale(0.75)
                .setTint(this.palette[0].hex)
                .setTintMode(entry.mode);

            this.sprites.push(sprite);

            this.add.text(x, y + 86, entry.name, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#e8e8ff'
            }).setOrigin(0.5);
        });

        this.colorText = this.add.text(400, 560, `Tint Color: ${this.palette[0].label}  —  Click anywhere to cycle`, {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffdd88'
        }).setOrigin(0.5);

        this.input.on('pointerdown', () =>
        {
            this.colorIndex = (this.colorIndex + 1) % this.palette.length;
            const current = this.palette[this.colorIndex];

            for (const sprite of this.sprites)
            {
                sprite.setTint(current.hex);
            }

            this.colorText.setText(`Tint Color: ${current.label}  —  Click anywhere to cycle`);
        });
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
