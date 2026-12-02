export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        this.add.image(480, 340, 'felt').setDisplaySize(960, 680);

        const wins = this.registry.get('wins') || 0;

        this.add.bitmapText(480, 48, 'arcade', 'WINS ' + wins, 16)
            .setOrigin(0.5)
            .setTint(0xffdd66);

        this.add.bitmapText(480, 146, 'arcade', 'SOLITAIRE', 52)
            .setOrigin(0.5)
            .setTint(0xffdd66);

        this.add.bitmapText(480, 204, 'arcade', 'CLASSIC KLONDIKE DRAW 1', 15)
            .setOrigin(0.5)
            .setTint(0xd8f3dc);

        //  Fanned four-aces showcase on the felt table
        const aces = [ 'spadesAce', 'heartsAce', 'clubsAce', 'diamondsAce' ];

        aces.forEach((frame, idx) =>
        {
            const offset = idx - 1.5;
            const card = this.add.image(480 + (offset * 52), 346 + (Math.abs(offset) * 8), 'cards', frame)
                .setScale(0.76)
                .setAngle(offset * 12);

            this.tweens.add({
                targets: card,
                y: card.y - 12,
                duration: 900,
                delay: idx * 140,
                ease: 'Sine.easeInOut',
                yoyo: true,
                repeat: -1
            });
        });

        this.add.bitmapText(
            480,
            496,
            'arcade',
            'DRAG CARDS OR STACKS BETWEEN COLUMNS\nDOUBLE CLICK TO SEND TO FOUNDATION',
            13
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setTint(0xd8f3dc);

        const prompt = this.add.bitmapText(480, 584, 'arcade', 'CLICK OR PRESS SPACE TO DEAL', 18)
            .setOrigin(0.5)
            .setTint(0xffffff);

        this.tweens.add({
            targets: prompt,
            alpha: 0.25,
            duration: 540,
            yoyo: true,
            repeat: -1
        });

        const start = () => this.scene.start('MainGame');

        this.input.once('pointerdown', start);
        this.input.keyboard.once('keydown-SPACE', start);
        this.input.keyboard.once('keydown-ENTER', start);
    }
}
