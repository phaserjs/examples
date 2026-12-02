class Example extends Phaser.Scene
{
    create ()
    {
        const style = { font: '16px Courier', fill: '#ffffff' };

        //  The joins of a stroked path come to a point. This is the default,
        //  and it is what the Canvas Renderer draws.
        const pointed = this.add.graphics();

        this.drawPaths(pointed, 70, 0xffcc00);

        const label = this.add.text(16, 16, '', style);

        //  A miter limit of 1 cuts every join off instead.
        //  This is how Phaser drew stroked paths in WebGL before version 4.3.
        const cut = this.add.graphics({ miterLimit: 1 });

        this.drawPaths(cut, 250, 0x33ccff);

        this.add.text(16, 196, 'this.add.graphics({ miterLimit: 1 })', style);

        //  The miterLimit method sets the limit for the paths stroked after it,
        //  so one Graphics object can have both.
        const mixed = this.add.graphics();

        mixed.lineStyle(12, 0xff0066, 1);

        mixed.miterLimit(1);
        mixed.strokeTriangle(60, 560, 120, 440, 180, 560);

        //  A limit of 2 cuts off the joins which are sharper than 60 degrees
        mixed.miterLimit(2);
        mixed.strokeTriangle(230, 560, 260, 440, 350, 560);

        //  No value goes back to the default of the Graphics object
        mixed.miterLimit();
        mixed.strokeTriangle(400, 560, 460, 440, 520, 560);

        this.add.text(16, 386, 'graphics.miterLimit(1)', style);
        this.add.text(250, 386, 'miterLimit(2)', style);
        this.add.text(420, 386, 'miterLimit()', style);

        //  Shapes have a miterLimit property, and a setMiterLimit method
        this.add.star(620, 505, 5, 20, 46).setStrokeStyle(10, 0x3ddc84).setMiterLimit(1);
        this.add.star(735, 505, 5, 20, 46).setStrokeStyle(10, 0x3ddc84);

        this.add.text(570, 386, 'star.setMiterLimit(1)', style);

        //  The default can be changed at any time. It is read when the
        //  Graphics object is rendered, so the paths don't have to be drawn again.
        const swap = () =>
        {
            pointed.defaultMiterLimit = (pointed.defaultMiterLimit === 10) ? 1 : 10;

            label.setText('graphics.defaultMiterLimit = ' + pointed.defaultMiterLimit + '   (click to change)');
        };

        swap();
        swap();

        this.input.on('pointerdown', swap);
    }

    drawPaths (graphics, y, color)
    {
        //  A zigzag
        graphics.lineStyle(14, color, 1);
        graphics.beginPath();
        graphics.moveTo(40, y + 90);

        for (let i = 1; i <= 8; i++)
        {
            graphics.lineTo(40 + i * 52, y + ((i % 2) ? 0 : 90));
        }

        graphics.strokePath();

        //  A star you can see through
        const star = [];

        for (let i = 0; i < 10; i++)
        {
            const radius = (i % 2) ? 24 : 58;
            const angle = i * Math.PI / 5 - Math.PI / 2;

            star.push({ x: 570 + Math.cos(angle) * radius, y: y + 52 + Math.sin(angle) * radius });
        }

        graphics.lineStyle(10, color, 0.5);
        graphics.strokePoints(star, true, true);

        //  A rectangle always has square corners
        graphics.lineStyle(10, color, 1);
        graphics.strokeRect(680, y + 10, 90, 80);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#12151f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
