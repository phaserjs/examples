class Example extends Phaser.Scene
{
    blends = [];
    amount = 0.85;
    autoPulse = true;
    statusText;

    preload ()
    {
        this.load.image('einstein', 'assets/pics/ra-einstein.png');
        this.load.image('grad', 'assets/skies/sunset.png');
    }

    create ()
    {
        this.add.text(400, 18, 'Blend Filter: Comparing 4 Blend Modes Side-by-Side', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, "Each card blends 'sunset' onto 'ra-einstein' via filters.internal.addBlend()", {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const modes = [
            { name: 'ADD', mode: Phaser.BlendModes.ADD, hex: '#fbbf24' },
            { name: 'SCREEN', mode: Phaser.BlendModes.SCREEN, hex: '#38bdf8' },
            { name: 'MULTIPLY', mode: Phaser.BlendModes.MULTIPLY, hex: '#f472b6' },
            { name: 'OVERLAY', mode: Phaser.BlendModes.OVERLAY, hex: '#4ade80' }
        ];

        const bg = this.add.graphics();
        const cols = 2;
        const cardW = 354;
        const cardH = 216;
        const gapX = 24;
        const gapY = 18;
        const startX = (800 - (cols * cardW + gapX)) * 0.5;
        const startY = 82;

        for (let i = 0; i < modes.length; i++)
        {
            const m = modes[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const left = startX + col * (cardW + gapX);
            const top = startY + row * (cardH + gapY);
            const cx = left + cardW * 0.5;

            bg.fillStyle(0x161f30, 1);
            bg.fillRoundedRect(left, top, cardW, cardH, 8);
            bg.lineStyle(1.5, 0x2f4160, 1);
            bg.strokeRoundedRect(left, top, cardW, cardH, 8);

            this.add.text(cx, top + 16, `BlendModes.${m.name}`, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: m.hex
            }).setOrigin(0.5);

            const img = this.add.image(cx, top + 118, 'einstein').setDisplaySize(220, 168);
            img.enableFilters();
            const filter = img.filters.internal.addBlend('grad', m.mode, this.amount);
            this.blends.push(filter);
        }

        this.statusText = this.add.text(400, 560, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd166'
        }).setOrigin(0.5);

        const togglePulse = () => { this.autoPulse = !this.autoPulse; };
        this.input.on('pointerdown', togglePulse);
        this.input.keyboard.on('keydown-SPACE', togglePulse);
        this.input.keyboard.on('keydown-UP', () =>
        {
            this.autoPulse = false;
            this.amount = Phaser.Math.Clamp(this.amount + 0.15, 0, 1.5);
        });
        this.input.keyboard.on('keydown-DOWN', () =>
        {
            this.autoPulse = false;
            this.amount = Phaser.Math.Clamp(this.amount - 0.15, 0, 1.5);
        });
    }

    update (time)
    {
        if (this.autoPulse)
        {
            this.amount = 0.55 + Math.sin(time * 0.0022) * 0.45;
        }

        for (const f of this.blends)
        {
            f.amount = this.amount;
        }

        this.statusText.setText(
            `Blend Amount: ${this.amount.toFixed(2)}  |  Click / SPACE: ${this.autoPulse ? 'pause' : 'resume'} pulse  |  UP/DOWN: manual amount`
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
