class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('pic', 'assets/pics/ra-einstein.png');
    }

    create ()
    {
        this.add.text(400, 16, 'ColorMatrix Filter: Built-in Preset Gallery', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 42, 'All 8 presets run via filters.internal.addColorMatrix() on the same texture', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const presets = [
            { name: 'ORIGINAL', apply: () => {} },
            { name: 'SEPIA', apply: cm => cm.sepia() },
            { name: 'NEGATIVE', apply: cm => cm.negative() },
            { name: 'BLACK & WHITE', apply: cm => cm.blackWhite() },
            { name: 'NIGHT VISION', apply: cm => cm.night(0.45) },
            { name: 'KODACHROME', apply: cm => cm.kodachrome() },
            { name: 'VINTAGE PINHOLE', apply: cm => cm.vintagePinhole() },
            { name: 'TECHNICOLOR', apply: cm => cm.technicolor() }
        ];

        const bg = this.add.graphics();
        const cols = 4;
        const cardW = 182;
        const cardH = 228;
        const gapX = 14;
        const gapY = 16;
        const startX = (800 - (cols * cardW + (cols - 1) * gapX)) * 0.5;
        const startY = 74;

        for (let i = 0; i < presets.length; i++)
        {
            const p = presets[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const left = startX + col * (cardW + gapX);
            const top = startY + row * (cardH + gapY);
            const cx = left + cardW * 0.5;

            bg.fillStyle(0x161f30, 1);
            bg.fillRoundedRect(left, top, cardW, cardH, 8);
            bg.lineStyle(1, 0x2f4160, 1);
            bg.strokeRoundedRect(left, top, cardW, cardH, 8);

            const img = this.add.image(cx, top + 98, 'pic').setDisplaySize(160, 152);
            if (i > 0)
            {
                const filter = img.enableFilters().filters.internal.addColorMatrix();
                p.apply(filter.colorMatrix);
            }

            this.add.text(cx, top + 202, p.name, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: i === 0 ? '#94a3b8' : '#ffd166'
            }).setOrigin(0.5);
        }

        this.add.text(400, 568, 'ColorMatrix transforms RGBA channels in a single 4x5 GPU matrix pass', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);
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
