class Example extends Phaser.Scene
{
    combo;
    keyBoxes = [];
    matchCount = 0;
    counterText;
    statusText;

    create ()
    {
        this.add.text(400, 32, 'Repeatable Key Combo: { resetOnMatch: true }', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 66, 'Type A B C repeatedly — resetOnMatch lets the combo fire again and again', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.combo = this.input.keyboard.createCombo('ABC', { resetOnMatch: true });

        const letters = [ 'A', 'B', 'C' ];
        const startX = 270;
        const gap = 130;

        for (let i = 0; i < letters.length; i++)
        {
            const cx = startX + i * gap;
            const bg = this.add.rectangle(cx, 240, 102, 102, 0x1b2436)
                .setStrokeStyle(3, 0x3b4d6b);
            const label = this.add.text(cx, 240, letters[i], {
                fontFamily: 'monospace',
                fontSize: '46px',
                fontStyle: 'bold',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            this.keyBoxes.push({ bg, label });
        }

        this.counterText = this.add.text(400, 376, 'Matches: 0', {
            fontFamily: 'monospace',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 434, 'Next key: A', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(400, 544, 'Click canvas to focus, then type ABC ABC ABC...', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', () =>
        {
            this.refreshKeycaps(false);
        });

        this.input.keyboard.on('keycombomatch', () =>
        {
            this.matchCount++;
            this.counterText.setText('Matches: ' + this.matchCount);
            this.refreshKeycaps(true);

            this.tweens.killTweensOf(this.counterText);
            this.counterText.setScale(1.28);
            this.tweens.add({
                targets: this.counterText,
                scale: 1,
                duration: 240,
                ease: 'Back.easeOut'
            });

            this.statusText.setText('KEY COMBO MATCHED! Ready for next ABC...').setColor('#4ade80');
        });

        this.refreshKeycaps(false);
    }

    refreshKeycaps (justMatched)
    {
        const letters = [ 'A', 'B', 'C' ];
        const progress = justMatched ? 3 : this.combo.index;

        for (let i = 0; i < this.keyBoxes.length; i++)
        {
            const box = this.keyBoxes[i];
            if (i < progress)
            {
                box.bg.setFillStyle(0x14532d).setStrokeStyle(3, 0x4ade80);
                box.label.setColor('#86efac');
            }
            else if (i === progress && !justMatched)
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

        if (!justMatched)
        {
            this.statusText.setText('Next key: ' + letters[progress]).setColor('#38bdf8');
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
