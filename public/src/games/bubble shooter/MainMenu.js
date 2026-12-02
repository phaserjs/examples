import { BUBBLE_COLORS } from './HexGrid.js';

export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        //  Subtle starfield backdrop
        for (let i = 0; i < 65; i++)
        {
            this.add.circle(
                Phaser.Math.Between(0, 640),
                Phaser.Math.Between(0, 640),
                Phaser.Math.Between(1, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.15, 0.55)
            );
        }

        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(320, 44, 'arcade', 'BEST SCORE ' + highscore, 16)
            .setOrigin(0.5)
            .setTint(0xffdd55);

        this.add.bitmapText(320, 146, 'arcade', 'BUBBLE', 52)
            .setOrigin(0.5)
            .setTint(0x55ddff);

        this.add.bitmapText(320, 206, 'arcade', 'SHOOTER', 52)
            .setOrigin(0.5)
            .setTint(0xff66aa);

        //  Display all 6 sharp-scaled 40x40 glossy bubble orbs in a gentle sine wave
        BUBBLE_COLORS.forEach((spec, idx) =>
        {
            const x = 145 + (idx * 70);
            const y = 322;
            const orb = this.add.image(x, y, spec.key);

            this.tweens.add({
                targets: orb,
                y: y - 16,
                duration: 720,
                delay: idx * 100,
                ease: 'Sine.easeInOut',
                yoyo: true,
                repeat: -1
            });
        });

        this.add.bitmapText(
            320,
            436,
            'arcade',
            'AIM WITH MOUSE  CLICK OR SPACE TO FIRE\nBANK SHOTS OFF WALLS  PRESS S TO SWAP',
            12
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setTint(0xbbbbdd);

        const prompt = this.add.bitmapText(320, 534, 'arcade', 'CLICK OR PRESS SPACE TO PLAY', 17)
            .setOrigin(0.5)
            .setTint(0xffdd55);

        this.tweens.add({
            targets: prompt,
            alpha: 0.25,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        const start = () => this.scene.start('MainGame');

        this.input.once('pointerdown', start);
        this.input.keyboard.once('keydown-SPACE', start);
        this.input.keyboard.once('keydown-ENTER', start);
    }
}
