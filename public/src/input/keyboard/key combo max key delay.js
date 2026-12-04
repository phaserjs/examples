class Example extends Phaser.Scene
{
    combo;
    keyBoxes = [];
    timerBar;
    timerLabel;
    statusText;
    lastKeyTime = 0;
    maxDelay = 1000;
    matched = false;

    create ()
    {
        this.add.text(400, 30, 'Key Combo with maxKeyDelay: 1000ms', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 64, 'Type PHASER quickly — you have 1 second between each key before the combo resets', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  They get 1 second to press the next key in the combo, or it resets.
        this.combo = this.input.keyboard.createCombo('phaser', {
            maxKeyDelay: this.maxDelay,
            resetOnMatch: true
        });

        const letters = [ 'P', 'H', 'A', 'S', 'E', 'R' ];
        const startX = 160;
        const gap = 96;

        for (let i = 0; i < letters.length; i++)
        {
            const cx = startX + i * gap;
            const bg = this.add.rectangle(cx, 236, 78, 86, 0x1b2436)
                .setStrokeStyle(3, 0x3b4d6b);
            const label = this.add.text(cx, 236, letters[i], {
                fontFamily: 'monospace',
                fontSize: '38px',
                fontStyle: 'bold',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            this.keyBoxes.push({ bg, label });
        }

        //  Visual countdown bar showing remaining maxKeyDelay window.
        this.add.rectangle(400, 344, 520, 22, 0x1e293b).setStrokeStyle(1, 0x3b4d6b);
        this.timerBar = this.add.rectangle(142, 344, 516, 16, 0x38bdf8).setOrigin(0, 0.5);

        this.timerLabel = this.add.text(400, 376, 'Delay timer starts on first key (P)', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 444, 'Type: P H A S E R', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 550, 'Click canvas to focus, then type PHASER faster than 1 key/sec', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', () =>
        {
            this.matched = false;
            this.lastKeyTime = this.time.now;
            this.refreshKeycaps();
        });

        this.input.keyboard.on('keycombomatch', () =>
        {
            this.matched = true;
            this.refreshKeycaps();
            this.statusText.setText('YOU TYPED PHASER QUICKLY!').setColor('#4ade80');
            this.timerBar.width = 516;
            this.timerBar.setFillStyle(0x4ade80);
            this.timerLabel.setText('Combo matched! Type PHASER again anytime');
        });

        this.refreshKeycaps();
    }

    refreshKeycaps ()
    {
        const progress = this.matched ? 6 : this.combo.index;

        for (let i = 0; i < this.keyBoxes.length; i++)
        {
            const box = this.keyBoxes[i];
            if (i < progress)
            {
                box.bg.setFillStyle(0x14532d).setStrokeStyle(3, 0x4ade80);
                box.label.setColor('#86efac');
            }
            else if (i === progress && !this.matched)
            {
                box.bg.setFillStyle(0x1e3a5f).setStrokeStyle(3, 0x38bdf8);
                box.label.setColor('#ffffff');
            }
            else
            {
                box.bg.setFillStyle(0x1b2436).setStrokeStyle(3, 0x3b4d6b);
                box.label.setColor('#64748b');
            }
        }

        if (!this.matched)
        {
            this.statusText.setText(`Progress: ${progress} / 6`).setColor('#ffd166');
        }
    }

    update ()
    {
        if (this.matched)
        {
            return;
        }

        if (this.combo.index > 0)
        {
            const elapsed = this.time.now - this.lastKeyTime;
            const remaining = Math.max(0, this.maxDelay - elapsed);
            const ratio = remaining / this.maxDelay;

            this.timerBar.width = 516 * ratio;
            this.timerBar.setFillStyle(ratio > 0.35 ? 0x38bdf8 : 0xf97316);

            if (remaining > 0)
            {
                this.timerLabel.setText(`Time left for next key: ${Math.ceil(remaining)} ms`);
            }
            else
            {
                this.timerLabel.setText('Delay expired (> 1000ms) — next key resets combo!');
            }
        }
        else
        {
            this.timerBar.width = 516;
            this.timerBar.setFillStyle(0x334155);
            this.timerLabel.setText('Delay timer starts on first key (P)');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f1624',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
