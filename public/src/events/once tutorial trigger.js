class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'One-Time Achievement Trigger with events.once()', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.collected = 0;

        this.counter = this.add.text(400, 92, 'Stars Collected: 0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            color: '#ffee88'
        }).setOrigin(0.5);

        //  Toast notification banner hidden off-screen at the top
        this.toast = this.add.container(400, -60, [
            this.add.rectangle(0, 0, 440, 66, 0x163826, 0.96).setStrokeStyle(3, 0x55ff99),
            this.add.text(0, -10, 'ACHIEVEMENT UNLOCKED!', { fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold', color: '#ffee55' }).setOrigin(0.5),
            this.add.text(0, 14, 'First Star Collector (fires ONLY once!)', { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff' }).setOrigin(0.5)
        ]).setDepth(20);

        //  Register a one-time listener — Phaser automatically unsubscribes it after the very first emit!
        this.events.once('first-star', () =>
        {
            this.tweens.chain({
                targets: this.toast,
                tweens: [
                    { y: 165, duration: 360, ease: 'Back.easeOut' },
                    { y: 165, duration: 2200 },
                    { y: -60, duration: 320, ease: 'Quad.easeIn' }
                ]
            });
        });

        for (let i = 0; i < 6; i++)
        {
            const star = this.add.sprite(150 + i * 100, 340, 'star')
                .setScale(0.75)
                .setInteractive({ useHandCursor: true });

            star.on('pointerdown', () =>
            {
                this.collected++;
                this.counter.setText(`Stars Collected: ${this.collected}`);
                //  Even though we emit 'first-star' on every click, events.once() fires only the FIRST time!
                this.events.emit('first-star');

                this.tweens.add({
                    targets: star,
                    scale: { from: 1.05, to: 0.75 },
                    angle: star.angle + 72,
                    duration: 240,
                    ease: 'Back.easeOut'
                });
            });
        }

        //  Trigger the first star automatically at 250ms so the achievement toast slides right into view
        this.time.delayedCall(250, () =>
        {
            this.collected = 1;
            this.counter.setText('Stars Collected: 1');
            this.events.emit('first-star');
        });

        this.add.text(400, 545, 'Click multiple stars — events.once("first-star") guarantees the toast fires exactly once', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
