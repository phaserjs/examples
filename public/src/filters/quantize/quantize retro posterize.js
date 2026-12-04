class Example extends Phaser.Scene
{
    filtersList = [];
    ditherOn = true;
    statusText;

    preload ()
    {
        this.load.image('pic', 'assets/pics/ra-einstein.png');
    }

    create ()
    {
        this.add.text(400, 18, 'Quantize Filter: Retro Color Posterization Levels', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Compare color-depth reduction from true color down to 2-level 1-bit retro posterization', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { label: 'TRUE COLOR (OFF)', steps: null, hex: '#94a3b8' },
            { label: '8 STEPS / CHANNEL', steps: [ 8, 8, 8, 1 ], hex: '#38bdf8' },
            { label: '4 STEPS / CHANNEL', steps: [ 4, 4, 4, 1 ], hex: '#4ade80' },
            { label: '2 STEPS (RETRO)', steps: [ 2, 2, 2, 1 ], hex: '#fbbf24' }
        ];

        const bg = this.add.graphics();
        const cols = 2;
        const cardW = 354;
        const cardH = 216;
        const gapX = 24;
        const gapY = 18;
        const startX = (800 - (cols * cardW + gapX)) * 0.5;
        const startY = 80;

        for (let i = 0; i < specs.length; i++)
        {
            const s = specs[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const left = startX + col * (cardW + gapX);
            const top = startY + row * (cardH + gapY);
            const cx = left + cardW * 0.5;

            bg.fillStyle(0x161f30, 1);
            bg.fillRoundedRect(left, top, cardW, cardH, 8);
            bg.lineStyle(1, 0x2f4160, 1);
            bg.strokeRoundedRect(left, top, cardW, cardH, 8);

            this.add.text(cx, top + 16, s.label, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: s.hex
            }).setOrigin(0.5);

            const img = this.add.image(cx, top + 118, 'pic').setDisplaySize(220, 168);
            if (s.steps)
            {
                const q = img.enableFilters().filters.internal.addQuantize({
                    steps: s.steps,
                    mode: 0,
                    dither: this.ditherOn
                });
                this.filtersList.push(q);
            }
        }

        this.statusText = this.add.text(400, 562, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.updateStatus();

        const toggleDither = () =>
        {
            this.ditherOn = !this.ditherOn;
            for (const q of this.filtersList)
            {
                q.dither = this.ditherOn;
            }
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleDither);
        this.input.keyboard.on('keydown-SPACE', toggleDither);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Ordered Dithering: ${this.ditherOn ? 'ON' : 'OFF'}  |  Click or press SPACE to toggle dithering`
        );
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
