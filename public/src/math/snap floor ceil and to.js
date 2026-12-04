class Example extends Phaser.Scene
{
    gap = 64;
    autoMove = true;
    rawX = 400;
    rawY = 300;
    gfx;
    readoutText;

    create ()
    {
        this.add.text(400, 18, 'Phaser.Math.Snap: Floor vs. To (Nearest) vs. Ceil', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Compare how all 3 Snap methods lock the same continuous coordinate onto a 64px grid', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Legend pills.
        this.add.text(145, 76, '● Floor (lower-left)', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#f97316' }).setOrigin(0.5);
        this.add.text(400, 76, '● To (nearest)', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#4ade80' }).setOrigin(0.5);
        this.add.text(655, 76, '● Ceil (upper-right)', { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#c084fc' }).setOrigin(0.5);

        this.gfx = this.add.graphics();

        this.readoutText = this.add.text(400, 540, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Move pointer to inspect snapping  |  Click / SPACE: change grid step (32 / 64 / 96)  |  R: auto', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 64 && pointer.x < 736 && pointer.y > 96 && pointer.y < 512)
            {
                this.autoMove = false;
                this.rawX = pointer.x;
                this.rawY = pointer.y;
            }
        });

        const cycleGap = () =>
        {
            this.gap = this.gap === 64 ? 96 : (this.gap === 96 ? 32 : 64);
        };

        this.input.on('pointerdown', cycleGap);
        this.input.keyboard.on('keydown-SPACE', cycleGap);
        this.input.keyboard.on('keydown-R', () => { this.autoMove = true; });
    }

    update (time)
    {
        if (this.autoMove)
        {
            const t = time * 0.0012;
            this.rawX = 400 + Math.cos(t) * 210;
            this.rawY = 304 + Math.sin(t * 1.5) * 120;
        }

        const step = this.gap;
        const floorX = Phaser.Math.Snap.Floor(this.rawX, step);
        const floorY = Phaser.Math.Snap.Floor(this.rawY, step);
        const toX = Phaser.Math.Snap.To(this.rawX, step);
        const toY = Phaser.Math.Snap.To(this.rawY, step);
        const ceilX = Phaser.Math.Snap.Ceil(this.rawX, step);
        const ceilY = Phaser.Math.Snap.Ceil(this.rawY, step);

        const g = this.gfx;
        g.clear();

        //  Grid canvas area (64..736, 96..512).
        g.fillStyle(0x121928, 1);
        g.fillRect(64, 96, 672, 416);

        g.lineStyle(1, 0x24324a, 1);
        for (let x = 64; x <= 736; x += step)
        {
            g.lineBetween(x, 96, x, 512);
        }
        for (let y = 96; y <= 512; y += step)
        {
            g.lineBetween(64, y, 736, y);
        }

        g.lineStyle(2, 0x334766, 1);
        g.strokeRect(64, 96, 672, 416);

        //  Highlight enclosing grid cell.
        g.fillStyle(0x38bdf8, 0.08);
        g.fillRect(floorX, floorY, step, step);
        g.lineStyle(1.5, 0x38bdf8, 0.35);
        g.strokeRect(floorX, floorY, step, step);

        //  Connectors from continuous point to each snapped coordinate.
        g.lineStyle(2, 0xf97316, 0.75);
        g.lineBetween(this.rawX, this.rawY, floorX, floorY);

        g.lineStyle(2, 0x4ade80, 0.85);
        g.lineBetween(this.rawX, this.rawY, toX, toY);

        g.lineStyle(2, 0xc084fc, 0.75);
        g.lineBetween(this.rawX, this.rawY, ceilX, ceilY);

        //  Snapped points.
        g.fillStyle(0xf97316, 1);
        g.fillCircle(floorX, floorY, 9);

        g.fillStyle(0x4ade80, 1);
        g.fillCircle(toX, toY, 10);
        g.lineStyle(2, 0xffffff, 0.9);
        g.strokeCircle(toX, toY, 10);

        g.fillStyle(0xc084fc, 1);
        g.fillCircle(ceilX, ceilY, 9);

        //  Continuous raw pointer marker.
        g.fillStyle(0xffffff, 1);
        g.fillCircle(this.rawX, this.rawY, 6);
        g.lineStyle(2, 0x38bdf8, 1);
        g.strokeCircle(this.rawX, this.rawY, 10);

        this.readoutText.setText(
            `Step:${step}px  |  Raw:(${Math.round(this.rawX)},${Math.round(this.rawY)})  |  Floor:(${floorX},${floorY})  To:(${toX},${toY})  Ceil:(${ceilX},${ceilY})`
        );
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
