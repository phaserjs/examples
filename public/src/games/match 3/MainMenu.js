import { GEM_TYPES } from './Gem.js';

export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        //  Subtle ambient stars behind the title
        for (let i = 0; i < 65; i++)
        {
            this.add.circle(
                Phaser.Math.Between(0, 800),
                Phaser.Math.Between(0, 600),
                Phaser.Math.Between(1, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.15, 0.55)
            );
        }

        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(400, 38, 'arcade', 'HIGH SCORE ' + highscore, 16)
            .setOrigin(0.5)
            .setTint(0xffdd55);

        this.add.bitmapText(400, 148, 'arcade', 'GEM SWAP', 52)
            .setOrigin(0.5)
            .setTint(0x66eeff);

        this.add.bitmapText(400, 206, 'arcade', 'MATCH-3 PUZZLE', 18)
            .setOrigin(0.5)
            .setTint(0xff88dd);

        //  Row of all 6 glossy gems floating gently in a staggered wave
        GEM_TYPES.forEach((spec, index) =>
        {
            const x = 175 + (index * 90);
            const y = 315;
            const gem = this.add.image(x, y, 'match3', spec.frame).setDisplaySize(64, 64);

            this.tweens.add({
                targets: gem,
                y: y - 16,
                duration: 750,
                delay: index * 110,
                ease: 'Sine.easeInOut',
                yoyo: true,
                repeat: -1
            });
        });

        this.add.bitmapText(
            400,
            428,
            'arcade',
            'CLICK OR DRAG ADJACENT GEMS TO SWAP\nMATCH 3 OR MORE TO SCORE CASCADES',
            13
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setTint(0xcccccc);

        const prompt = this.add.bitmapText(400, 514, 'arcade', 'CLICK OR PRESS SPACE TO PLAY', 17)
            .setOrigin(0.5)
            .setTint(0xffdd55);

        this.tweens.add({
            targets: prompt,
            alpha: 0.25,
            duration: 520,
            yoyo: true,
            repeat: -1
        });

        const start = () => this.scene.start('MainGame');

        this.input.once('pointerdown', start);
        this.input.keyboard.once('keydown-SPACE', start);
        this.input.keyboard.once('keydown-ENTER', start);
    }
}
