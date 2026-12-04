class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 28, 'Phaser.Math Interpolation Curves: Linear, SmoothStep, Bezier & CatmullRom', {
            fontFamily: 'Arial',
            fontSize: '19px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const waypoints = [ 0, 0.85, 0.25, 1 ];

        this.curves = [
            { x: 70, y: 105, w: 300, h: 165, color: 0x55ccff, title: 'Linear(0, 1, t)', fn: (t) => Phaser.Math.Linear(0, 1, t) },
            { x: 430, y: 105, w: 300, h: 165, color: 0x55ff99, title: 'SmoothStep(t, 0, 1)', fn: (t) => Phaser.Math.SmoothStep(t, 0, 1) },
            { x: 70, y: 345, w: 300, h: 165, color: 0xffaa44, title: 'Interpolation.Bezier([0, 0.85, 0.25, 1], t)', fn: (t) => Phaser.Math.Interpolation.Bezier(waypoints, t) },
            { x: 430, y: 345, w: 300, h: 165, color: 0xff66cc, title: 'Interpolation.CatmullRom([0, 0.85, 0.25, 1], t)', fn: (t) => Phaser.Math.Interpolation.CatmullRom(waypoints, t) }
        ];

        const g = this.add.graphics();

        for (const c of this.curves)
        {
            //  Graph box
            g.fillStyle(0x131b2c, 1);
            g.fillRect(c.x, c.y, c.w, c.h);
            g.lineStyle(2, 0x3b5278, 1);
            g.strokeRect(c.x, c.y, c.w, c.h);

            //  Plot 80 curve samples
            g.lineStyle(3, c.color, 1);
            g.beginPath();
            for (let i = 0; i <= 80; i++)
            {
                const t = i / 80;
                const val = c.fn(t);
                const px = c.x + t * c.w;
                const py = c.y + c.h - val * c.h;
                if (i === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
            g.strokePath();

            this.add.text(c.x + c.w / 2, c.y - 16, c.title, {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ddeeff'
            }).setOrigin(0.5);

            c.dot = this.add.circle(c.x, c.y + c.h, 8, c.color).setStrokeStyle(2, 0xffffff);
        }

        this.tLabel = this.add.text(400, 560, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const t = (time % 2800) / 2800;

        for (const c of this.curves)
        {
            const val = c.fn(t);
            c.dot.setPosition(c.x + t * c.w, c.y + c.h - val * c.h);
        }

        this.tLabel.setText(`Shared parameter t = ${t.toFixed(2)}  —  Compare how each function maps [0..1]`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c101c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
