class Example extends Phaser.Scene
{
    curves = [];
    progress = 0;
    paused = false;
    animGfx;

    create ()
    {
        this.add.text(400, 18, 'Phaser.Math.Easing — Live Curve Visualizer', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Each panel plots y = ease(t) from 0 to 1 alongside a live tracer dot and preview slider', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { name: 'Quadratic.InOut', fn: Phaser.Math.Easing.Quadratic.InOut, color: 0x38bdf8, hex: '#38bdf8' },
            { name: 'Cubic.Out', fn: Phaser.Math.Easing.Cubic.Out, color: 0x4ade80, hex: '#4ade80' },
            { name: 'Back.Out', fn: Phaser.Math.Easing.Back.Out, color: 0xfbbf24, hex: '#fbbf24' },
            { name: 'Bounce.Out', fn: Phaser.Math.Easing.Bounce.Out, color: 0xf472b6, hex: '#f472b6' },
            { name: 'Elastic.Out', fn: Phaser.Math.Easing.Elastic.Out, color: 0xc084fc, hex: '#c084fc' },
            { name: 'Expo.InOut', fn: Phaser.Math.Easing.Expo.InOut, color: 0xf97316, hex: '#f97316' }
        ];

        const bgGfx = this.add.graphics();
        const cols = 3;
        const cardW = 234;
        const cardH = 212;
        const gapX = 18;
        const gapY = 18;
        const startX = (800 - (cols * cardW + (cols - 1) * gapX)) * 0.5;
        const startY = 80;

        for (let i = 0; i < specs.length; i++)
        {
            const s = specs[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const left = startX + col * (cardW + gapX);
            const top = startY + row * (cardH + gapY);

            bgGfx.fillStyle(0x161f30, 1);
            bgGfx.fillRoundedRect(left, top, cardW, cardH, 8);
            bgGfx.lineStyle(1.5, s.color, 0.55);
            bgGfx.strokeRoundedRect(left, top, cardW, cardH, 8);

            this.add.text(left + cardW * 0.5, top + 16, s.name, {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: s.hex
            }).setOrigin(0.5);

            //  Plot area inside card.
            const plotX = left + 24;
            const plotY = top + 46;
            const plotW = cardW - 48;
            const plotH = 110;

            bgGfx.lineStyle(1, 0x2b3b54, 1);
            bgGfx.strokeRect(plotX, plotY, plotW, plotH);

            //  Draw static curve polyline.
            bgGfx.lineStyle(2.5, s.color, 0.95);
            bgGfx.beginPath();
            const samples = 60;
            for (let k = 0; k <= samples; k++)
            {
                const t = k / samples;
                const val = s.fn(t);
                const px = plotX + t * plotW;
                const py = plotY + plotH - val * plotH;
                if (k === 0) bgGfx.moveTo(px, py);
                else bgGfx.lineTo(px, py);
            }
            bgGfx.strokePath();

            //  Horizontal motion preview rail underneath the graph.
            const railY = top + 186;
            bgGfx.lineStyle(2, 0x334155, 1);
            bgGfx.lineBetween(plotX, railY, plotX + plotW, railY);

            this.curves.push({ spec: s, plotX, plotY, plotW, plotH, railY });
        }

        this.animGfx = this.add.graphics();

        this.add.text(400, 566, 'Click or press SPACE to pause / resume curve tracers', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const toggle = () => { this.paused = !this.paused; };
        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
    }

    update (time, delta)
    {
        if (!this.paused)
        {
            this.progress = (this.progress + delta * 0.00045) % 1.25;
        }

        const t = Math.min(1, this.progress);
        const g = this.animGfx;
        g.clear();

        for (const c of this.curves)
        {
            const val = c.spec.fn(t);
            const gx = c.plotX + t * c.plotW;
            const gy = c.plotY + c.plotH - val * c.plotH;
            const rx = c.plotX + val * c.plotW;

            g.lineStyle(1, 0xffffff, 0.25);
            g.lineBetween(gx, c.plotY, gx, c.plotY + c.plotH);

            g.fillStyle(0xffffff, 1);
            g.fillCircle(gx, gy, 5);
            g.lineStyle(2, c.spec.color, 1);
            g.strokeCircle(gx, gy, 7);

            g.fillStyle(c.spec.color, 1);
            g.fillCircle(rx, c.railY, 7);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
