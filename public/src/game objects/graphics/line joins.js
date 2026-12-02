class Example extends Phaser.Scene
{
    create ()
    {
        //  The joins of a stroked path can be pointed, cut off, or round.
        //  This is the line join of the Canvas API, and has the same three values.
        //  The default is 'miter'.

        const joins = [ 'miter', 'bevel', 'round' ];
        const colors = [ 0xffd60a, 0x4cc9f0, 0xf72585 ];

        //  A Graphics object takes the join for all of its paths in its options.
        joins.forEach((join, i) =>
        {
            const x = 60 + i * 250;

            const graphics = this.add.graphics({ lineJoin: join });

            graphics.lineStyle(26, colors[i]);

            graphics.beginPath();
            graphics.moveTo(x, 190);
            graphics.lineTo(x + 45, 80);
            graphics.lineTo(x + 90, 190);
            graphics.lineTo(x + 135, 80);
            graphics.lineTo(x + 180, 190);
            graphics.strokePath();

            this.add.text(x + 90, 244, "lineJoin: '" + join + "'", { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5);
        });

        //  The lineJoin method sets the join for the paths stroked after it,
        //  so one Graphics object can have all three. These triangles are see-through,
        //  to show that a path doesn't overlap itself at a join.
        const mixed = this.add.graphics();

        mixed.lineStyle(22, 0xffffff, 0.5);

        joins.forEach((join, i) =>
        {
            const x = 150 + i * 250;

            mixed.lineJoin(join);
            mixed.strokeTriangle(x - 70, 380, x + 70, 380, x, 290);
        });

        //  Round joins make a path of many short lines into one smooth line.
        //  This one is drawn again every frame, with a gradient.
        this.trail = this.add.graphics({ lineJoin: 'round' });

        //  A Shape has the setLineJoin method.
        this.star = this.add.star(150, 520, 5, 22, 50)
            .setStrokeStyle(12, 0x80ffdb)
            .setLineJoin('round');

        this.add.polygon(400, 520, [ 0, 80, 50, 0, 100, 80, 50, 50 ])
            .setStrokeLinearGradient(12, 0, 0, 100, 80, [ 0xff006e, 0xffbe0b ])
            .setLineJoin('round');

        this.add.triangle(650, 520, 0, 90, 110, 90, 55, 0)
            .setStrokeStyle(12, 0x4cc9f0)
            .setLineJoin('bevel');

        this.add.text(16, 16, 'Line joins: miter, bevel and round', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const trail = this.trail;
        const t = time / 1000;

        trail.clear();
        trail.lineLinearGradient(14, 40, 0, 760, 0, [ 0x7400b8, 0x5390d9, 0x80ffdb, 0xffd60a ]);
        trail.beginPath();

        for (let i = 0; i <= 24; i++)
        {
            const x = 40 + i * 30;
            const y = 425 + Math.sin(i * 1.9 + t * 2) * 14 * Math.sin(i / 24 * Math.PI);

            if (i === 0)
            {
                trail.moveTo(x, y);
            }
            else
            {
                trail.lineTo(x, y);
            }
        }

        trail.strokePath();

        this.star.angle += 0.3;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#10141f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
