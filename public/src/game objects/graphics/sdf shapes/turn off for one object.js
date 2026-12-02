class Example extends Phaser.Scene
{
    graphics;
    label;
    triangles = false;

    create ()
    {
        this.graphics = this.add.graphics();

        const graphics = this.graphics;

        //  A gradient across a circle and a rounded rectangle
        graphics.fillGradientStyle(0xff0066, 0xffcc00, 0x00ccff, 0x66ff66, 1);
        graphics.fillCircle(210, 210, 150);
        graphics.fillRoundedRect(420, 60, 300, 300, 80);

        //  Strokes you can see through
        graphics.lineStyle(40, 0xffffff, 0.5);
        graphics.strokeRoundedRect(110, 420, 220, 120, 30);
        graphics.strokeRect(470, 420, 220, 120);

        this.label = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });

        this.show();

        this.input.on('pointerdown', () =>
        {
            this.triangles = !this.triangles;

            if (this.triangles)
            {
                //  Draw this one Graphics object with triangles, as Phaser did before 4.3
                graphics.setRenderNodeRole('Submitter', 'BatchHandlerTriFlat');
            }
            else
            {
                //  Go back to the default, which is set by `render.sdfShapes` in the game config
                graphics.setRenderNodeRole('Submitter', null);
            }

            this.show();
        });
    }

    show ()
    {
        this.label.setText([
            (this.triangles) ? "setRenderNodeRole('Submitter', 'BatchHandlerTriFlat')" : "setRenderNodeRole('Submitter', null)",
            (this.triangles) ? 'Triangles. Click to swap.' : 'Signed distance fields, the default. Click to swap.'
        ]);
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
