class Example extends Phaser.Scene
{
    combo;
    keyBoxes = [];
    statusText;
    matched = false;

    create ()
    {
        this.add.text(400, 32, 'Keyboard Combo: createCombo("ABCD")', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 68, 'Type A, B, C, D in order — any wrong key resets the combo back to the start', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Create a simple one-shot key combo for 'ABCD'.
        this.combo = this.input.keyboard.createCombo('ABCD');

        const letters = [ 'A', 'B', 'C', 'D' ];
        const startX = 220;
        const gap = 120;

        for (let i = 0; i < letters.length; i++)
        {
            const cx = startX + i * gap;
            const bg = this.add.rectangle(cx, 260, 94, 94, 0x1b2436)
                .setStrokeStyle(3, 0x3b4d6b);
            const label = this.add.text(cx, 260, letters[i], {
                fontFamily: 'monospace',
                fontSize: '42px',
                fontStyle: 'bold',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            this.keyBoxes.push({ bg, label });
        }

        this.statusText = this.add.text(400, 396, 'Waiting for key: A   (0 / 4)', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(400, 540, 'Click canvas to focus, then type A B C D  |  Click after match to reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', () =>
        {
            if (!this.matched)
            {
                this.refreshKeycaps();
            }
        });

        this.input.keyboard.on('keycombomatch', () =>
        {
            this.matched = true;
            this.refreshKeycaps();
            this.statusText.setText('KEY COMBO MATCHED!').setColor('#4ade80');
        });

        this.input.on('pointerdown', () =>
        {
            if (this.matched)
            {
                this.scene.restart();
            }
        });

        this.refreshKeycaps();
    }

    refreshKeycaps ()
    {
        const letters = [ 'A', 'B', 'C', 'D' ];
        const progress = this.matched ? 4 : this.combo.index;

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
            this.statusText.setText(`Waiting for key: ${letters[progress]}   (${progress} / 4)`).setColor('#38bdf8');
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
