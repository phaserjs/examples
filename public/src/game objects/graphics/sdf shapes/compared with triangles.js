class Example extends Phaser.Scene
{
    create ()
    {
        //  The same drawing, twice.

        //  This one is drawn the way Graphics drew before Phaser 4.3: every shape is cut into triangles.
        const triangles = this.add.graphics();

        triangles.setRenderNodeRole('Submitter', 'BatchHandlerTriFlat');

        //  This one draws each circle, rounded rectangle and line as a single quad,
        //  and the shader works out which pixels are inside the shape (a signed distance field).
        //  It's what every Graphics and Shape does by default.
        const shapes = this.add.graphics();

        this.draw(triangles);
        this.draw(shapes);

        const labels = [
            this.add.text(16, 16, 'Triangles', { font: '16px Courier', fill: '#ffffff' }),
            this.add.text(416, 16, 'Signed distance fields', { font: '16px Courier', fill: '#ffffff' })
        ];

        //  Two cameras, side by side. Each one looks at one of the drawings.
        const left = this.cameras.main.setViewport(0, 0, 400, 600);
        const right = this.cameras.add(400, 0, 400, 600);

        left.ignore([ shapes, labels ]);
        right.ignore([ triangles, labels ]);

        //  And one for the labels, which doesn't zoom
        this.cameras.add(0, 0, 800, 600).ignore([ triangles, shapes ]);

        //  Zoom in on the small shapes in the middle
        this.tweens.add({
            targets: [ left, right ],
            zoom: 14,
            duration: 5000,
            ease: 'Sine.easeInOut',
            hold: 2500,
            repeatDelay: 2500,
            yoyo: true,
            repeat: -1
        });
    }

    draw (graphics)
    {
        //  A gradient, which runs across the whole of each shape
        graphics.fillGradientStyle(0xff0066, 0xffcc00, 0x00ccff, 0x66ff66, 1);
        graphics.fillCircle(110, 120, 80);
        graphics.fillRoundedRect(220, 40, 150, 160, 40);

        //  Strokes you can see through
        graphics.lineStyle(16, 0xffffff, 0.5);
        graphics.strokeCircle(110, 480, 70);
        graphics.strokeRoundedRect(220, 400, 150, 160, { tl: 50, tr: 10, bl: 10, br: 50 });

        //  Small shapes, in the middle, where the cameras zoom in
        graphics.fillStyle(0xffcc00, 1);

        for (let i = 0; i < 8; i++)
        {
            graphics.fillCircle(176 + i * 7, 284, 0.5 + i * 0.4);
        }

        graphics.lineStyle(1, 0x00ccff, 1);
        graphics.strokeCircle(190, 300, 8);

        graphics.lineStyle(0.5, 0xffffff, 1);
        graphics.strokeCircle(190, 300, 5);

        graphics.fillStyle(0xff0066, 1);
        graphics.fillRoundedRect(202, 293, 22, 14, 4);

        graphics.lineStyle(1, 0x66ff66, 1);
        graphics.strokeRoundedRect(176, 312, 48, 8, 4);

        for (let i = 0; i < 6; i++)
        {
            graphics.lineStyle(0.25 + i * 0.25, 0xffffff, 1);
            graphics.lineBetween(176, 326 + i * 2, 224, 324 + i * 3);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1c2333',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
