class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Camera Combat Feedback: Shake, Flash & Fade', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.boss = this.add.sprite(400, 290, 'monsters', 'magmagolem').setScale(1.0);

        this.status = this.add.text(400, 455, 'Click any button below to trigger a built-in Camera Effect', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#ffdd99'
        }).setOrigin(0.5);

        const buttons = [
            { x: 150, label: 'Shake (Impact)', color: '#993322', fn: () =>
            {
                this.cameras.main.shake(260, 0.02);
                this.status.setText('cameras.main.shake(260, 0.02)');
            } },
            { x: 325, label: 'Flash (Damage)', color: '#aa2244', fn: () =>
            {
                this.cameras.main.flash(300, 255, 80, 60);
                this.status.setText('cameras.main.flash(300, 255, 80, 60)');
            } },
            { x: 500, label: 'Fade Out -> In', color: '#224488', fn: () =>
            {
                this.status.setText('cameras.main.fadeOut(400) -> fadeIn(400)');
                this.cameras.main.fadeOut(400, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () =>
                {
                    this.cameras.main.fadeIn(400, 0, 0, 0);
                });
            } },
            { x: 665, label: 'Combo Hit!', color: '#774411', fn: () =>
            {
                this.cameras.main.shake(220, 0.025);
                this.cameras.main.flash(180, 255, 240, 180);
                this.status.setText('Combined Shake + Bright Flash!');
            } }
        ];

        for (const b of buttons)
        {
            const btn = this.add.text(b.x, 530, b.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: b.color,
                padding: { x: 14, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', b.fn);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a0c08',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
