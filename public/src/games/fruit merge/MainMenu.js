import { FRUITS } from './FruitCatalog.js';

export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        //  Warm decorative orchard frame
        this.add.rectangle(400, 320, 740, 580, 0xfff7e4)
            .setStrokeStyle(6, 0xc98a4b);

        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(400, 62, 'arcade', 'BEST SCORE ' + highscore, 16)
            .setOrigin(0.5)
            .setTint(0xb5651d);

        this.add.bitmapText(400, 146, 'arcade', 'FRUIT MERGE', 44)
            .setOrigin(0.5)
            .setTint(0xe0483e);

        this.add.bitmapText(400, 200, 'arcade', 'DROP AND COMBINE TO GROW A WATERMELON', 12)
            .setOrigin(0.5)
            .setTint(0x7c5032);

        //  Evolution parade showing all 8 fruit tiers in ascending order
        const xs = [ 92, 144, 202, 270, 350, 442, 546, 668 ];

        FRUITS.forEach((fruit, index) =>
        {
            const sprite = this.add.image(xs[index], 340, fruit.key)
                .setScale(index >= 6 ? 0.68 : 0.84);

            this.tweens.add({
                targets: sprite,
                y: 324,
                duration: 750,
                delay: index * 95,
                ease: 'Sine.easeInOut',
                yoyo: true,
                repeat: -1
            });
        });

        this.add.bitmapText(400, 466, 'arcade', 'MOVE MOUSE OR ARROWS  CLICK OR SPACE TO DROP', 12)
            .setOrigin(0.5)
            .setTint(0x7c5032);

        const prompt = this.add.bitmapText(400, 534, 'arcade', 'CLICK OR PRESS SPACE TO PLAY', 18)
            .setOrigin(0.5)
            .setTint(0x3a8f3a);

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
