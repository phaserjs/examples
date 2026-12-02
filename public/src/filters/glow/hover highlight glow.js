class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Phaser 4 Hover Glow Highlight Filter (RPG Selection)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const units = [
            { frame: 'hero-warrior', name: 'Paladin', glowColor: 0xffdd44 },
            { frame: 'hero-mage', name: 'Arcanist', glowColor: 0x44ddff },
            { frame: 'icegolem', name: 'Frost Guardian', glowColor: 0x66ffbb },
            { frame: 'magmagolem', name: 'Pyro Titan', glowColor: 0xff5533 }
        ];

        this.status = this.add.text(400, 525, 'Hover or click any champion to animate their Phaser 4 Glow filter', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        units.forEach((u, i) =>
        {
            const x = 145 + i * 170;
            const y = 300;

            const sprite = this.add.sprite(x, y, 'monsters', u.frame)
                .setScale(0.75)
                .setInteractive({ useHandCursor: true });

            sprite.enableFilters();
            const glow = sprite.filters.external.addGlow(u.glowColor, i === 1 ? 5 : 0, 0, 1, false, 10);

            this.add.text(x, 425, u.name, {
                fontFamily: 'Arial',
                fontSize: '16px',
                color: '#ffffff'
            }).setOrigin(0.5);

            sprite.on('pointerover', () =>
            {
                this.tweens.add({
                    targets: glow,
                    outerStrength: 6,
                    duration: 180,
                    ease: 'Quad.easeOut'
                });
                this.tweens.add({ targets: sprite, scale: 0.85, duration: 150, ease: 'Back.easeOut' });
                this.status.setText(`Selected: ${u.name}  (Glow outerStrength tweened 0 -> 6)`);
            });

            sprite.on('pointerout', () =>
            {
                this.tweens.add({
                    targets: glow,
                    outerStrength: 0,
                    duration: 220,
                    ease: 'Quad.easeOut'
                });
                this.tweens.add({ targets: sprite, scale: 0.75, duration: 160, ease: 'Quad.easeOut' });
            });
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
