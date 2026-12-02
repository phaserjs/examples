class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Single Click, Double-Click & Long-Press Detection', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.target = this.add.sprite(400, 290, 'star')
            .setScale(1.7)
            .setInteractive({ useHandCursor: true });

        //  Radial progress ring shown while holding for a long press
        this.holdArc = this.add.arc(400, 290, 110, -90, -90, false, 0xffee44, 0.28)
            .setStrokeStyle(4, 0xffee44);

        this.eventText = this.add.text(400, 468, 'Tap, Double-Click (<300ms), or Hold (>500ms) the Star!', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.counts = { single: 0, double: 0, long: 0 };
        this.statsText = this.add.text(400, 525, 'Single: 0   |   Double: 0   |   Long-Press: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#cceeff'
        }).setOrigin(0.5);

        this.lastTapTime = 0;
        this.isHolding = false;
        this.holdElapsed = 0;
        this.longTriggered = false;

        this.target.on('pointerdown', () =>
        {
            this.isHolding = true;
            this.holdElapsed = 0;
            this.longTriggered = false;
            this.target.setScale(1.55);
        });

        this.input.on('pointerup', () =>
        {
            if (!this.isHolding)
            {
                return;
            }

            this.isHolding = false;
            this.holdArc.endAngle = -90;
            this.target.setScale(1.7);

            if (this.longTriggered)
            {
                return;
            }

            const now = this.time.now;
            if (now - this.lastTapTime < 300)
            {
                this.counts.double++;
                this.lastTapTime = 0;
                this.triggerFeedback('DOUBLE-CLICK!', 0x66ff99);
            }
            else
            {
                this.counts.single++;
                this.lastTapTime = now;
                this.triggerFeedback('SINGLE CLICK!', 0x66ccff);
            }
        });
    }

    triggerFeedback (msg, color)
    {
        this.eventText.setText(msg);
        this.target.setTint(color);
        this.tweens.add({
            targets: this.target,
            scale: { from: 2.05, to: 1.7 },
            duration: 220,
            ease: 'Back.easeOut',
            onComplete: () => this.target.clearTint()
        });
        this.statsText.setText(`Single: ${this.counts.single}   |   Double: ${this.counts.double}   |   Long-Press: ${this.counts.long}`);
    }

    update (time, delta)
    {
        if (this.isHolding && !this.longTriggered)
        {
            this.holdElapsed += delta;
            const ratio = Phaser.Math.Clamp(this.holdElapsed / 500, 0, 1);
            this.holdArc.endAngle = -90 + ratio * 360;

            if (ratio >= 1)
            {
                this.longTriggered = true;
                this.counts.long++;
                this.triggerFeedback('LONG PRESS ACTIVATED!', 0xffaa33);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
