class Example extends Phaser.Scene
{
    create ()
    {
        //  The line of a Shape can be a gradient too. The methods take the width
        //  of the line first, and then the same points and colors as the fills.
        const neon = [ 0xff006e, 0xffbe0b, 0x3a86ff ];

        this.add.rectangle(100, 150, 100, 100)
            .setStrokeLinearGradient(10, 0, 0, 100, 100, neon);

        this.add.rectangle(250, 150, 100, 100)
            .setRounded(28)
            .setStrokeLinearGradient(10, 0, 0, 0, 100, [ 0x80ffdb, 0x5390d9, 0x7400b8 ]);

        //  A ring.
        const ring = this.add.circle(400, 150, 50)
            .setStrokeLinearGradient(14, 0, 0, 100, 100, [ 0x4cc9f0, 0xf72585 ]);

        //  A fill and a line can each have a gradient of their own.
        this.add.ellipse(550, 150, 120, 84)
            .setFillRadialGradient(60, 42, 0, 60, [ 0x3a0ca3, 0x10002b ])
            .setStrokeLinearGradient(6, 0, 0, 120, 0, [ 0xf72585, 0x4cc9f0 ]);

        //  An Arc which isn't closed is a gauge. Green at one end, red at the other.
        const gauge = this.add.arc(700, 150, 50, 135, 45);

        gauge.closePath = false;
        gauge.setStrokeLinearGradient(14, 0, 0, 100, 0, [ 0x38b000, 0xffd60a, 0xd00000 ]);

        //  The joins of a path come to a point, and the gradient runs through them.
        const triangle = this.add.triangle(100, 400, 0, 100, 100, 100, 50, 0)
            .setStrokeLinearGradient(8, 0, 0, 0, 100, [ 0xffffff, 0x80ffdb, 0x5390d9 ]);

        const star = this.add.star(250, 400, 5, 24, 56)
            .setStrokeRadialGradient(6, 56, 56, 20, 56, [ 0xff7b00, 0xffd60a, 0xffffff ]);

        const hexagon = [];

        for (let i = 0; i < 6; i++)
        {
            hexagon.push(52 + Math.cos(i * Math.PI / 3) * 52, 52 + Math.sin(i * Math.PI / 3) * 52);
        }

        this.add.polygon(400, 400, hexagon)
            .setStrokeLinearGradient(10, 0, 0, 104, 104, neon);

        //  A wave, which is a Curve with no fill.
        const points = [];

        for (let i = 0; i <= 12; i++)
        {
            points.push(i * 10, 50 + Math.sin(i * Math.PI / 3) * 40);
        }

        this.add.curve(550, 400, new Phaser.Curves.Spline(points))
            .setSmoothness(96)
            .setStrokeLinearGradient(8, 0, 0, 120, 0, [ 0xb5179e, 0x4cc9f0, 0x80ffdb ]);

        //  The lines of a Grid.
        this.add.grid(700, 400, 120, 120, 24, 24)
            .setStrokeOutside(true)
            .setStrokeLinearGradient(2, 0, 0, 120, 120, [ 0xffbe0b, 0xff006e, 0x3a86ff ]);

        //  Line Shapes, each with a gradient which fades to nothing at its far end.
        //  The width of a Line is set with setLineWidth.
        this.lines = [];

        for (let i = 0; i < 25; i++)
        {
            const x = 100 + i * 25;

            const line = this.add.line(0, 0, x, 585, x, 535, 0xffffff)
                .setOrigin(0)
                .setLineWidth(6)
                .setStrokeLinearGradient(6, x, 585, x, 535, [ Phaser.Display.Color.HSVToRGB(i / 25, 0.8, 1).color, { color: 0xffffff, alpha: 0 } ]);

            this.lines.push(line);
        }

        const names = [ 'Rectangle', 'rounded', 'Arc', 'Ellipse', 'Arc', 'Triangle', 'Star', 'Polygon', 'Curve', 'Grid' ];

        names.forEach((name, i) =>
        {
            this.add.text(100 + (i % 5) * 150, 235 + Math.floor(i / 5) * 245, name, { font: '14px Courier', fill: '#8d99ae' }).setOrigin(0.5);
        });

        this.add.text(16, 16, 'setStrokeLinearGradient and setStrokeRadialGradient', { font: '16px Courier', fill: '#ffffff' });

        this.tweens.add({
            targets: [ ring, triangle, star ],
            angle: 360,
            duration: 9000,
            repeat: -1
        });

        //  The gauge fills and empties. The gradient stays where it is,
        //  so the end of the Arc moves through the colors.
        this.tweens.addCounter({
            from: 150,
            to: 405,
            duration: 2600,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
            onUpdate: tween =>
            {
                gauge.setEndAngle(tween.getValue());
            }
        });
    }

    update (time)
    {
        //  A Line can be moved, and its gradient set again, at any time.
        this.lines.forEach((line, i) =>
        {
            const x = 100 + i * 25;
            const top = 535 + Math.sin(time / 400 + i * 0.5) * 20;

            line.setTo(x, 585, x, top);
            line.setStrokeLinearGradient(6, x, 585, x, top, [ Phaser.Display.Color.HSVToRGB(i / 25, 0.8, 1).color, { color: 0xffffff, alpha: 0 } ]);
        });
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
