class Example extends Phaser.Scene
{
    create ()
    {
        const graphics = this.add.graphics();

        //  A linear gradient runs along a line, which here goes down the screen.
        //  Two stops with the same offset make a hard edge: the horizon.
        graphics.fillLinearGradientStyle(0, 0, 0, 600, [
            { color: 0x0b1d51 },
            { color: 0x7b3fa0, offset: 0.35 },
            { color: 0xff7e5f, offset: 0.58 },
            { color: 0xfeb47b, offset: 0.62 },
            { color: 0x14213d, offset: 0.62 },
            { color: 0x000814 }
        ]);
        graphics.fillRect(0, 0, 800, 600);

        //  A radial gradient runs outwards from a circle to a larger one.
        //  This one fades to nothing, which makes a glow.
        graphics.fillRadialGradientStyle(400, 372, 20, 260, [
            { color: 0xfff3b0, alpha: 0.9 },
            { color: 0xff9e00, alpha: 0.35, offset: 0.3 },
            { color: 0xff5400, alpha: 0 }
        ]);
        graphics.fillCircle(400, 372, 260);

        //  The sun. Only the top half of it is above the horizon.
        graphics.fillRadialGradientStyle(400, 372, 0, 70, [ 0xffffff, 0xfff3b0, 0xffb703 ]);
        graphics.slice(400, 372, 70, Math.PI, 0);
        graphics.fillPath();

        //  Hills, each a filled path with a gradient from its top to the horizon.
        this.hill(graphics, 372, 110, 0.011, 0, [ 0x3a0ca3, 0x240046 ]);
        this.hill(graphics, 372, 70, 0.017, 2, [ 0x240046, 0x10002b ]);

        //  Any shape can be filled. A gradient belongs to the Graphics object,
        //  not to the shape, so each of these sets one across itself first.
        graphics.fillLinearGradientStyle(60, 0, 260, 0, [ 0xf72585, 0x7209b7, 0x4361ee, 0x4cc9f0 ]);
        graphics.fillRoundedRect(60, 440, 200, 110, 28);

        //  A center away from the middle of a circle gives it the highlight of a ball.
        graphics.fillRadialGradientStyle(375, 468, 4, 95, [ 0xffffff, { color: 0xe63946, offset: 0.25 }, 0x5c0a14 ]);
        graphics.fillCircle(400, 495, 58);

        //  Stripes: every color is given twice, at each end of its band.
        const stripes = [];
        const colors = [ 0xffbe0b, 0xfb5607, 0xff006e, 0x8338ec, 0x3a86ff ];

        colors.forEach((color, i) =>
        {
            stripes.push({ color: color, offset: i / 5 }, { color: color, offset: (i + 1) / 5 });
        });

        graphics.fillLinearGradientStyle(595, 453, 685, 543, stripes);

        const star = [];

        for (let i = 0; i < 10; i++)
        {
            const radius = (i % 2) ? 28 : 64;
            const angle = i * Math.PI / 5 - Math.PI / 2;

            star.push({ x: 640 + Math.cos(angle) * radius, y: 498 + Math.sin(angle) * radius });
        }

        graphics.fillPoints(star, true);

        this.add.text(16, 16, 'fillLinearGradientStyle and fillRadialGradientStyle', { font: '16px Courier', fill: '#ffffff' });
    }

    hill (graphics, base, height, frequency, phase, colors)
    {
        graphics.fillLinearGradientStyle(0, base - height, 0, base + 40, colors);
        graphics.beginPath();
        graphics.moveTo(0, base + 40);

        for (let x = 0; x <= 800; x += 8)
        {
            graphics.lineTo(x, base - height * (0.5 + 0.5 * Math.sin(x * frequency + phase)) * (0.6 + 0.4 * Math.sin(x * frequency * 2.7 + phase)));
        }

        graphics.lineTo(800, base + 40);
        graphics.closePath();
        graphics.fillPath();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
