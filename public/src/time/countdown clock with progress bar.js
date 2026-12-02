class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Countdown Timer with getRemainingSeconds() & Progress Bar', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.durationMs = 15000;

        //  Digital clock readout
        this.clockText = this.add.text(400, 215, '15.0s', {
            fontFamily: 'monospace',
            fontSize: '86px',
            fontStyle: 'bold',
            color: '#66ffaa'
        }).setOrigin(0.5);

        //  Smooth horizontal remaining-time bar
        this.add.rectangle(400, 330, 560, 32, 0x101828).setStrokeStyle(3, 0x66aaff);
        this.barFill = this.add.rectangle(124, 330, 552, 24, 0x44ee88).setOrigin(0, 0.5);

        this.statusText = this.add.text(400, 400, 'Timer running...', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#ddeeff'
        }).setOrigin(0.5);

        this.startTimer();

        //  Controls
        const buttons = [
            { x: 240, label: 'Pause / Resume', fn: () =>
            {
                this.timerEvent.paused = !this.timerEvent.paused;
                this.statusText.setText(this.timerEvent.paused ? 'PAUSED' : 'Timer running...');
            } },
            { x: 425, label: 'Restart 15s', fn: () => this.startTimer() },
            { x: 585, label: 'Skip to 4s', fn: () =>
            {
                this.timerEvent.elapsed = this.durationMs - 4000;
            } }
        ];

        for (const b of buttons)
        {
            const btn = this.add.text(b.x, 505, b.label, {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#243c68',
                padding: { x: 16, y: 10 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', b.fn);
        }
    }

    startTimer ()
    {
        if (this.timerEvent)
        {
            this.timerEvent.remove(false);
        }

        this.statusText.setText('Timer running...');
        this.timerEvent = this.time.delayedCall(this.durationMs, () =>
        {
            this.statusText.setText("TIME'S UP! Click Restart to run again.");
            this.cameras.main.flash(260, 255, 80, 60);
        });
    }

    update ()
    {
        const remaining = this.timerEvent.getRemainingSeconds();
        const ratio = 1 - this.timerEvent.getProgress();

        this.clockText.setText(`${remaining.toFixed(1)}s`);
        this.barFill.width = 552 * ratio;

        if (remaining <= 5)
        {
            this.clockText.setColor('#ff5555');
            this.barFill.fillColor = 0xff4455;
        }
        else if (remaining <= 10)
        {
            this.clockText.setColor('#ffdd44');
            this.barFill.fillColor = 0xffcc33;
        }
        else
        {
            this.clockText.setColor('#66ffaa');
            this.barFill.fillColor = 0x44ee88;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
