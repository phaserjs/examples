class Example extends Phaser.Scene
{
    sprites = [];

    preload ()
    {
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        this.add.text(400, 22, 'Blocky Filter: Pixel Block Size Comparison', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 50, 'Side-by-side comparison of filters.internal.addBlocky({ size: { x, y } })', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const levels = [
            { label: 'ORIGINAL (1x1)', size: 1, hex: '#94a3b8' },
            { label: 'BLOCKY 4x4', size: 4, hex: '#38bdf8' },
            { label: 'BLOCKY 8x8', size: 8, hex: '#4ade80' },
            { label: 'BLOCKY 14x14', size: 14, hex: '#fbbf24' }
        ];

        const bg = this.add.graphics();
        const cardW = 176;
        const cardH = 380;
        const gap = 16;
        const startX = (800 - (4 * cardW + 3 * gap)) * 0.5;

        for (let i = 0; i < levels.length; i++)
        {
            const lv = levels[i];
            const left = startX + i * (cardW + gap);
            const cx = left + cardW * 0.5;

            bg.fillStyle(0x161f30, 1);
            bg.fillRoundedRect(left, 100, cardW, cardH, 8);
            bg.lineStyle(1.5, 0x2f4160, 1);
            bg.strokeRoundedRect(left, 100, cardW, cardH, 8);

            this.add.text(cx, 126, lv.label, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: lv.hex
            }).setOrigin(0.5);

            const sprite = this.add.image(cx, 300, 'contra').setScale(0.62);
            if (lv.size > 1)
            {
                sprite.enableFilters().filters.internal.addBlocky({
                    size: { x: lv.size, y: lv.size }
                });
            }

            this.sprites.push({ sprite, phase: i * 0.9 });
        }

        this.add.text(400, 536, 'Blocky averages pixels inside each cell for a clean mosaic effect', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const t = time * 0.0025;
        for (const item of this.sprites)
        {
            item.sprite.y = 300 + Math.sin(t + item.phase) * 14;
        }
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
