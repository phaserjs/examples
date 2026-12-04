class Example extends Phaser.Scene
{
    combo;
    caps = [];
    statusText;
    matchCount = 0;

    create ()
    {
        this.add.text(400, 28, 'Arrow Sequence Key Combo (KeyCode Array)', {
            fontFamily: 'monospace',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 62, 'Enter: UP x3, DOWN x3, LEFT x3, RIGHT x3   (resetOnMatch: true)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  37 = LEFT, 38 = UP, 39 = RIGHT, 40 = DOWN
        const codes = [ 38, 38, 38, 40, 40, 40, 37, 37, 37, 39, 39, 39 ];
        const symbols = [ '↑', '↑', '↑', '↓', '↓', '↓', '←', '←', '←', '→', '→', '→' ];

        this.combo = this.input.keyboard.createCombo(codes, { resetOnMatch: true });

        const cols = 6;
        const cellW = 104;
        const cellH = 88;
        const gapX = 14;
        const gapY = 18;
        const startX = (800 - (cols * cellW + (cols - 1) * gapX)) * 0.5 + cellW * 0.5;
        const startY = 180;

        for (let i = 0; i < symbols.length; i++)
        {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = startX + col * (cellW + gapX);
            const cy = startY + row * (cellH + gapY);

            const bg = this.add.rectangle(cx, cy, cellW, cellH, 0x182234)
                .setStrokeStyle(2, 0x3b4d6b);

            const arrow = this.add.text(cx, cy - 8, symbols[i], {
                fontFamily: 'monospace',
                fontSize: '34px',
                fontStyle: 'bold',
                color: '#cbd5e1'
            }).setOrigin(0.5);

            const codeTxt = this.add.text(cx, cy + 28, String(codes[i]), {
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#64748b'
            }).setOrigin(0.5);

            this.caps.push({ bg, arrow, codeTxt });
        }

        this.statusText = this.add.text(400, 412, 'Progress: 0 / 12   |   Matches: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(400, 544, 'Click canvas to focus, then press the arrow keys in order', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown', () =>
        {
            this.refreshCaps(false);
        });

        this.input.keyboard.on('keycombomatch', () =>
        {
            this.matchCount++;
            this.refreshCaps(true);
            this.statusText.setText(`KONAMI CODE ENTERED!  (Matches: ${this.matchCount})`).setColor('#4ade80');
        });

        this.refreshCaps(false);
    }

    refreshCaps (justMatched)
    {
        const progress = justMatched ? this.caps.length : this.combo.index;

        for (let i = 0; i < this.caps.length; i++)
        {
            const cap = this.caps[i];
            if (i < progress)
            {
                cap.bg.setFillStyle(0x14532d).setStrokeStyle(2.5, 0x4ade80);
                cap.arrow.setColor('#86efac');
                cap.codeTxt.setColor('#4ade80');
            }
            else if (i === progress && !justMatched)
            {
                cap.bg.setFillStyle(0x1e3a5f).setStrokeStyle(2.5, 0x38bdf8);
                cap.arrow.setColor('#ffffff');
                cap.codeTxt.setColor('#7dd3fc');
            }
            else
            {
                cap.bg.setFillStyle(0x182234).setStrokeStyle(2, 0x3b4d6b);
                cap.arrow.setColor('#64748b');
                cap.codeTxt.setColor('#475569');
            }
        }

        if (!justMatched)
        {
            this.statusText.setText(`Progress: ${progress} / 12   |   Matches: ${this.matchCount}`).setColor('#38bdf8');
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
