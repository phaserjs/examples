class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('ui', 'assets/ui/nine-slice.png', 'assets/ui/nine-slice.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 44, 'NineSlice Interactive Game Menu', {
            fontFamily: 'Arial',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Background menu frame
        this.add.nineslice(400, 315, 'ui', 'PopupBackground400', 410, 380, 32, 32, 32, 32);

        this.status = this.add.text(400, 550, 'Select a menu option above', {
            fontFamily: 'Arial',
            fontSize: '18px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const options = [
            { label: 'NEW ADVENTURE', frame: 'YellowButtonSml', color: '#3a2200', width: 290 },
            { label: 'CONTINUE GAME', frame: 'blue_button00', color: '#ffffff', width: 290 },
            { label: 'OPTIONS & AUDIO', frame: 'blue_button00', color: '#ffffff', width: 290 },
            { label: 'QUIT TO DESKTOP', frame: 'blue_button00', color: '#ffffff', width: 250 }
        ];

        options.forEach((opt, i) =>
        {
            const y = 195 + i * 78;

            const btn = this.add.nineslice(400, y, 'ui', opt.frame, opt.width, 58, 22, 22, 16, 16)
                .setInteractive({ useHandCursor: true });

            const text = this.add.text(400, y - 2, opt.label, {
                fontFamily: 'Arial',
                fontSize: '19px',
                fontStyle: 'bold',
                color: opt.color
            }).setOrigin(0.5);

            btn.on('pointerover', () =>
            {
                btn.setTint(0xfff5bb);
                this.tweens.add({ targets: [ btn, text ], scale: 1.05, duration: 100, ease: 'Quad.easeOut' });
            });

            btn.on('pointerout', () =>
            {
                btn.clearTint();
                this.tweens.add({ targets: [ btn, text ], scale: 1, duration: 120, ease: 'Quad.easeOut' });
            });

            btn.on('pointerdown', () =>
            {
                btn.setScale(0.96);
                text.setScale(0.96);
                this.status.setText(`Clicked: ${opt.label}`);
            });

            btn.on('pointerup', () =>
            {
                btn.setScale(1.05);
                text.setScale(1.05);
            });
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#161030',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
