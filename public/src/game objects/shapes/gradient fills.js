class Example extends Phaser.Scene
{
    create ()
    {
        //  Every Shape can be filled with a gradient of as many colors as you like.
        //  The points of a gradient are in the coordinates of the Shape itself,
        //  where 0, 0 is its top left, so it moves, scales and turns with the Shape.

        //  A linear gradient runs along a line. This one goes from corner to corner.
        const rectangle = this.add.rectangle(100, 150, 110, 110)
            .setFillLinearGradient(0, 0, 110, 110, [ 0xff006e, 0xffbe0b ]);

        //  Down a rounded Rectangle, through three colors.
        this.add.rectangle(250, 150, 110, 110)
            .setRounded(26)
            .setFillLinearGradient(0, 0, 0, 110, [ 0x4cc9f0, 0x4361ee, 0x3a0ca3 ]);

        //  A radial gradient runs outwards, from one circle to a larger one.
        //  A center away from the middle of a circle gives it the highlight of a ball.
        const ball = this.add.circle(400, 150, 55)
            .setFillRadialGradient(36, 32, 4, 84, [ 0xffffff, { color: 0xe63946, offset: 0.25 }, 0x5c0a14 ]);

        //  Each stop has an alpha of its own, so a gradient can fade to nothing.
        this.add.ellipse(550, 150, 130, 100)
            .setFillRadialGradient(65, 50, 0, 65, [ 0xfff3b0, { color: 0xff9e00, alpha: 0.8 }, { color: 0xff5400, alpha: 0 } ]);

        //  Two stops with the same offset make a hard edge, so these are stripes.
        const stripes = [];
        const colors = [ 0xffbe0b, 0xfb5607, 0xff006e, 0x8338ec, 0x3a86ff ];

        colors.forEach((color, i) =>
        {
            stripes.push({ color: color, offset: i / 5 }, { color: color, offset: (i + 1) / 5 });
        });

        this.add.arc(700, 150, 55, 140, 40)
            .setFillLinearGradient(0, 0, 110, 110, stripes);

        const triangle = this.add.triangle(100, 400, 0, 110, 110, 110, 55, 0)
            .setFillLinearGradient(0, 0, 0, 110, [ 0xffffff, 0x80ffdb, 0x5390d9 ]);

        const star = this.add.star(250, 400, 5, 26, 60)
            .setFillRadialGradient(60, 60, 0, 60, [ 0xffffff, { color: 0xffd60a, offset: 0.35 }, 0xff7b00 ]);

        //  A hexagon, with the same stripes across it.
        const hexagon = [];

        for (let i = 0; i < 6; i++)
        {
            hexagon.push(55 + Math.cos(i * Math.PI / 3) * 55, 55 + Math.sin(i * Math.PI / 3) * 55);
        }

        this.add.polygon(400, 400, hexagon)
            .setFillLinearGradient(0, 0, 110, 0, stripes);

        //  A Curve is filled from the points of its curve.
        const spline = new Phaser.Curves.Spline([ 0, 50, 35, 0, 95, 15, 120, 70, 80, 110, 25, 100, 0, 50 ]);

        this.add.curve(550, 400, spline)
            .setSmoothness(64)
            .setFillLinearGradient(0, 0, 120, 110, [ 0xb5179e, 0x7209b7, 0x4cc9f0 ]);

        //  In a Grid the gradient lies across the whole Grid, and each cell shows its part of it.
        this.add.grid(700, 400, 120, 120, 20, 20)
            .setFillLinearGradient(0, 0, 120, 120, [ 0xffbe0b, 0xff006e, 0x8338ec, 0x3a86ff ]);

        const names = [ 'Rectangle', 'rounded', 'Arc', 'Ellipse', 'Arc', 'Triangle', 'Star', 'Polygon', 'Curve', 'Grid' ];

        names.forEach((name, i) =>
        {
            this.add.text(100 + (i % 5) * 150, 240 + Math.floor(i / 5) * 250, name, { font: '14px Courier', fill: '#8d99ae' }).setOrigin(0.5);
        });

        this.add.text(16, 16, 'setFillLinearGradient and setFillRadialGradient', { font: '16px Courier', fill: '#ffffff' });

        //  The gradient belongs to the Shape, so it turns and grows with it.
        this.tweens.add({
            targets: [ rectangle, triangle, star ],
            angle: 360,
            duration: 9000,
            repeat: -1
        });

        this.tweens.add({
            targets: ball,
            scale: 1.15,
            duration: 900,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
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
