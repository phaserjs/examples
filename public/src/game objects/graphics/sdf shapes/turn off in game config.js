class Example extends Phaser.Scene
{
    create ()
    {
        //  The game config below sets `render.sdfShapes` to false.
        //  Every Graphics and Shape in the game is then drawn with triangles, as in Phaser 4.2 and earlier.
        const triangles = this.add.graphics();

        this.draw(triangles, 200);

        //  You can still turn it on for one object, by giving it the node which draws the shapes
        const shapes = this.add.graphics();

        shapes.setRenderNodeRole('Submitter', 'BatchHandlerShape');

        this.draw(shapes, 600);

        this.add.text(200, 24, 'sdfShapes: false', { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);
        this.add.text(600, 24, "'BatchHandlerShape'", { font: '16px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);
    }

    draw (graphics, x)
    {
        graphics.fillGradientStyle(0xff0066, 0xffcc00, 0x00ccff, 0x66ff66, 1);
        graphics.fillCircle(x, 200, 130);

        graphics.lineStyle(30, 0xffffff, 0.5);
        graphics.strokeRoundedRect(x - 130, 380, 260, 160, 40);

        graphics.fillStyle(0xffcc00, 1);

        for (let i = 0; i < 12; i++)
        {
            graphics.fillCircle(x - 110 + i * 20, 460, 0.5 + i * 0.5);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1c2333',
    parent: 'phaser-example',
    render: {
        sdfShapes: false
    },
    scene: Example
};

const game = new Phaser.Game(config);
