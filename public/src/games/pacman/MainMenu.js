export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        const highscore = this.registry.get('highscore') || 0;

        this.add.bitmapText(224, 24, 'arcade', 'HIGH SCORE', 14)
            .setOrigin(0.5)
            .setTint(0xffffff);

        this.add.bitmapText(224, 46, 'arcade', String(highscore).padStart(6, '0'), 16)
            .setOrigin(0.5)
            .setTint(0xffcc44);

        this.add.bitmapText(224, 112, 'arcade', 'PAC-MAN', 42)
            .setOrigin(0.5)
            .setTint(0xffee00);

        //  Classic ghost cast roll call
        const cast = [
            { name: 'blinky', label: 'SHADOW   BLINKY', color: 0xff2222 },
            { name: 'pinky', label: 'SPEEDY   PINKY', color: 0xffaadd },
            { name: 'inky', label: 'BASHFUL  INKY', color: 0x22ffff },
            { name: 'clyde', label: 'POKEY    CLYDE', color: 0xffaa33 }
        ];

        cast.forEach((entry, i) =>
        {
            const y = 186 + (i * 44);
            const ghost = this.add.sprite(96, y, 'sprites');
            ghost.play(entry.name + '-right');

            this.add.bitmapText(132, y, 'arcade', entry.label, 14)
                .setOrigin(0, 0.5)
                .setTint(entry.color);
        });

        //  Animated chase parade across the lower screen
        const paradeY = 398;
        const pac = this.add.sprite(-32, paradeY, 'sprites').play('pac-right');
        const chasers = [ 'blinky', 'pinky', 'inky', 'clyde' ].map((name, i) =>
            this.add.sprite(-76 - (i * 36), paradeY, 'sprites').play(name + '-right')
        );

        this.tweens.add({
            targets: [ pac, ...chasers ],
            x: '+=640',
            duration: 3800,
            repeat: -1,
            repeatDelay: 400
        });

        this.add.bitmapText(224, 462, 'arcade', 'ARROWS OR WASD TO MOVE', 13)
            .setOrigin(0.5)
            .setTint(0xaaaaaa);

        const prompt = this.add.bitmapText(224, 514, 'arcade', 'CLICK OR PRESS SPACE', 15)
            .setOrigin(0.5)
            .setTint(0xffee00);

        this.tweens.add({
            targets: prompt,
            alpha: 0.2,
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
}
