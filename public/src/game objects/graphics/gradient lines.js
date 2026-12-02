class Example extends Phaser.Scene
{
    create ()
    {
        this.graphics = this.add.graphics();

        this.add.text(16, 16, 'lineLinearGradient and lineRadialGradient', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const graphics = this.graphics;
        const t = time / 1000;

        graphics.clear();

        //  A radial gradient runs outwards from one circle to a larger one.
        //  Its last stop has an alpha of 0, so these lines fade out as they leave the center.
        graphics.lineRadialGradient(3, 400, 250, 20, 240, [ 0xffffff, { color: 0x4cc9f0, offset: 0.3 }, { color: 0x3a0ca3, alpha: 0 } ]);

        for (let i = 0; i < 48; i++)
        {
            const angle = i / 48 * Math.PI * 2 + t * 0.15;
            const length = 170 + Math.sin(i * 5 + t * 2) * 60;

            graphics.lineBetween(
                400 + Math.cos(angle) * 24, 250 + Math.sin(angle) * 24,
                400 + Math.cos(angle) * length, 250 + Math.sin(angle) * length
            );
        }

        //  A linear gradient runs along a line, which here goes across the screen.
        //  The gradient lies across the Graphics object, not along the path, so the
        //  colors stay where they are as the path moves through them.
        graphics.lineLinearGradient(5, 80, 0, 720, 0, [ 0xff006e, 0xffbe0b, 0x80ffdb, 0x3a86ff, 0xf72585 ]);

        for (let n = 0; n < 2; n++)
        {
            graphics.beginPath();

            for (let i = 0; i <= 240; i++)
            {
                const a = i / 240 * Math.PI * 2;
                const radius = 150 + Math.sin(a * (5 + n * 2) + t * (1 + n * 0.5)) * 45;
                const x = 400 + Math.cos(a + n * 0.4) * radius * 2;
                const y = 250 + Math.sin(a + n * 0.4) * radius * 0.9;

                if (i === 0)
                {
                    graphics.moveTo(x, y);
                }
                else
                {
                    graphics.lineTo(x, y);
                }
            }

            graphics.closePath();
            graphics.strokePath();
        }

        //  Every shape can be stroked. These four share one gradient, which runs down them,
        //  and is set once for them all.
        graphics.lineLinearGradient(8, 0, 470, 0, 570, [ 0xffffff, 0x80ffdb, 0x5390d9, 0x7400b8 ]);
        graphics.strokeRoundedRect(90, 470, 130, 100, 24);
        graphics.strokeCircle(320, 520, 50);
        graphics.strokeTriangle(420, 570, 540, 570, 480, 470);
        graphics.strokeEllipse(645, 520, 130, 100);

        //  A line and a fill each have a gradient of their own.
        graphics.fillRadialGradient(400, 250, 0, 24, [ 0xffffff, 0x4cc9f0 ]);
        graphics.fillCircle(400, 250, 20);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
