class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 28, 'Graphics Animated Sonar / Radar Sweep', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#66ff99'
        }).setOrigin(0.5);

        this.cx = 400;
        this.cy = 315;
        this.radius = 230;
        this.sweepAngle = -Math.PI / 4;

        //  Static radar grid background
        const grid = this.add.graphics();
        grid.fillStyle(0x041a0e, 1);
        grid.fillCircle(this.cx, this.cy, this.radius);

        grid.lineStyle(2, 0x1e7a44, 0.7);
        for (let r = 1; r <= 4; r++)
        {
            grid.strokeCircle(this.cx, this.cy, (this.radius / 4) * r);
        }

        grid.lineStyle(1, 0x1e7a44, 0.5);
        grid.lineBetween(this.cx - this.radius, this.cy, this.cx + this.radius, this.cy);
        grid.lineBetween(this.cx, this.cy - this.radius, this.cx, this.cy + this.radius);

        //  Random radar contacts that brighten when the sweep beam passes over them
        this.blips = [];
        for (let i = 0; i < 9; i++)
        {
            const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const d = Phaser.Math.FloatBetween(45, this.radius - 24);
            this.blips.push({
                x: this.cx + Math.cos(a) * d,
                y: this.cy + Math.sin(a) * d,
                angle: a,
                alpha: 0.7
            });
        }

        this.dynamicGfx = this.add.graphics();

        this.add.text(400, 572, 'Click inside the radar to add a new sonar target contact', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#44cc77'
        }).setOrigin(0.5);

        this.input.on('pointerdown', (pointer) =>
        {
            const dist = Phaser.Math.Distance.Between(this.cx, this.cy, pointer.x, pointer.y);
            if (dist < this.radius - 10)
            {
                const a = Phaser.Math.Angle.Between(this.cx, this.cy, pointer.x, pointer.y);
                this.blips.push({ x: pointer.x, y: pointer.y, angle: a, alpha: 1 });
            }
        });
    }

    update (time, delta)
    {
        this.sweepAngle = Phaser.Math.Angle.Wrap(this.sweepAngle + 0.0018 * delta);

        const g = this.dynamicGfx;
        g.clear();

        //  Layered trailing wedge for the phosphor sweep glow
        const slices = 16;
        const arcSpan = 0.65;

        for (let i = 0; i < slices; i++)
        {
            const t = i / slices;
            const a0 = this.sweepAngle - arcSpan * (1 - t);
            const a1 = this.sweepAngle - arcSpan * (1 - (i + 1) / slices);

            g.fillStyle(0x33ff77, t * 0.22);
            g.beginPath();
            g.moveTo(this.cx, this.cy);
            g.arc(this.cx, this.cy, this.radius, a0, a1, false);
            g.closePath();
            g.fillPath();
        }

        //  Bright leading sweep arm
        g.lineStyle(3, 0x88ffaa, 1);
        g.lineBetween(
            this.cx,
            this.cy,
            this.cx + Math.cos(this.sweepAngle) * this.radius,
            this.cy + Math.sin(this.sweepAngle) * this.radius
        );

        //  Update and draw blips
        for (const b of this.blips)
        {
            const diff = Math.abs(Phaser.Math.Angle.ShortestBetween(
                Phaser.Math.RadToDeg(this.sweepAngle),
                Phaser.Math.RadToDeg(b.angle)
            ));

            if (diff < 8)
            {
                b.alpha = 1;
            }
            else
            {
                b.alpha = Math.max(0.15, b.alpha - 0.00045 * delta);
            }

            g.fillStyle(0x66ff99, b.alpha);
            g.fillCircle(b.x, b.y, 5);
            g.lineStyle(2, 0x66ff99, b.alpha * 0.6);
            g.strokeCircle(b.x, b.y, 6 + (1 - b.alpha) * 14);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#020e07',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
