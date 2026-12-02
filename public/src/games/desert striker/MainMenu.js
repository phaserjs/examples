export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');

        this.desert;
        this.clouds;
    }

    create ()
    {
        this.desert = this.add.tileSprite(0, 0, 256, 320, 'desert').setOrigin(0).setScale(2);
        this.clouds = this.add.tileSprite(0, 0, 256, 320, 'clouds').setOrigin(0).setScale(2).setAlpha(0.7);

        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(256, 36, 'arcade', 'BEST ' + String(highscore).padStart(6, '0'), 16)
            .setOrigin(0.5)
            .setTint(0xffdd66);

        this.add.bitmapText(256, 148, 'arcade', 'DESERT', 48)
            .setOrigin(0.5)
            .setTint(0xffaa33);

        this.add.bitmapText(256, 206, 'arcade', 'STRIKER', 48)
            .setOrigin(0.5)
            .setTint(0x66eeff);

        //  Hovering hero ship showcase
        const ship = this.add.sprite(256, 336, 'ship').setScale(3);
        ship.play('shipCenter');

        this.tweens.add({
            targets: ship,
            y: 320,
            duration: 900,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        //  Power-up legend
        const p1 = this.add.sprite(152, 434, 'powerUp').setScale(2);
        p1.play('powerWeapon');
        this.add.bitmapText(184, 434, 'arcade', 'WEAPON UPGRADE', 14).setOrigin(0, 0.5).setTint(0xffcc66);

        const p2 = this.add.sprite(152, 474, 'powerUp').setScale(2);
        p2.play('powerShield');
        this.add.bitmapText(184, 474, 'arcade', 'SHIELD REPAIR', 14).setOrigin(0, 0.5).setTint(0x66eeff);

        this.add.bitmapText(256, 530, 'arcade', 'ARROWS OR WASD TO FLY  SPACE TO FIRE', 11)
            .setOrigin(0.5)
            .setTint(0xeeeeee);

        const prompt = this.add.bitmapText(256, 578, 'arcade', 'CLICK OR PRESS SPACE', 16)
            .setOrigin(0.5)
            .setTint(0xffffff);

        this.tweens.add({
            targets: prompt,
            alpha: 0.25,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        const start = () =>
        {
            this.scene.start('MainGame');
        };

        this.input.once('pointerdown', start);
        this.input.keyboard.once('keydown-SPACE', start);
        this.input.keyboard.once('keydown-ENTER', start);
    }

    update ()
    {
        this.desert.tilePositionY -= 0.7;
        this.clouds.tilePositionY -= 1.5;
    }
}
