export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        //  A starfield which drifts down the screen
        this.add.sky(0x050510).addStars({ count: 70, speedY: 16, size: 2, farSize: 1 });

        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(400, 32, 'arcade', 'HI-SCORE ' + String(highscore).padStart(5, '0'), 18)
            .setOrigin(0.5)
            .setTint(0xffcc44);

        this.add.bitmapText(400, 118, 'arcade', 'SPACE', 52)
            .setOrigin(0.5)
            .setTint(0x55ff77);

        this.add.bitmapText(400, 174, 'arcade', 'INVADERS', 52)
            .setOrigin(0.5)
            .setTint(0x44eeff);

        //  Classic arcade score advance table
        const rows = [
            { key: 'mothership', anim: null, tint: 0xff3344, scale: 1.1, label: '= ? MYSTERY' },
            { key: 'invader1', anim: 'invader1Idle', tint: 0x44eeff, scale: 1.75, label: '= 30 POINTS' },
            { key: 'invader2', anim: 'invader2Idle', tint: 0x55ff77, scale: 1.75, label: '= 20 POINTS' },
            { key: 'invader3', anim: 'invader3Idle', tint: 0xffee55, scale: 1.75, label: '= 10 POINTS' }
        ];

        rows.forEach((row, index) =>
        {
            const y = 258 + (index * 46);
            const sprite = this.add.sprite(290, y, row.key).setScale(row.scale);

            if (row.anim)
            {
                sprite.setTint(row.tint);
                sprite.play(row.anim);
            }

            this.add.bitmapText(340, y, 'arcade', row.label, 18)
                .setOrigin(0, 0.5)
                .setTint(row.tint);
        });

        this.add.bitmapText(400, 472, 'arcade', 'ARROWS OR A D TO MOVE  SPACE TO FIRE', 14)
            .setOrigin(0.5)
            .setTint(0xaaaaaa);

        const prompt = this.add.bitmapText(400, 526, 'arcade', 'CLICK OR PRESS SPACE TO START', 18)
            .setOrigin(0.5)
            .setTint(0xffffff);

        this.tweens.add({
            targets: prompt,
            alpha: 0.2,
            duration: 550,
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
}
