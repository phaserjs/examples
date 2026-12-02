class Example extends Phaser.Scene
{
    graphics;
    info;
    triangles = false;

    create ()
    {
        this.graphics = this.add.graphics();

        this.info = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff', backgroundColor: '#12151f' });

        //  Click to draw the circles with triangles, as Phaser did before 4.3, and again to go back
        this.input.on('pointerdown', () =>
        {
            this.triangles = !this.triangles;

            this.graphics.setRenderNodeRole('Submitter', (this.triangles) ? 'BatchHandlerTriFlat' : null);
        });
    }

    update (time)
    {
        const graphics = this.graphics;
        const t = time / 1000;

        //  The whole Graphics is cleared and drawn again, every frame
        graphics.clear();

        for (let i = 0; i < 10000; i++)
        {
            //  A sunflower: each seed is a little further out, and 137.5 degrees round from the last
            const distance = 3.6 * Math.sqrt(i);
            const angle = i * 2.39996 + t * 0.1;
            const wave = Math.sin(distance * 0.05 - t * 2);

            const x = 400 + Math.cos(angle) * distance * (1 + wave * 0.04);
            const y = 300 + Math.sin(angle) * distance * (1 + wave * 0.04);

            graphics.fillStyle(Phaser.Display.Color.HSVToRGB((i / 10000 + t * 0.05) % 1, 0.8, 1).color, 1);
            graphics.fillCircle(x, y, 2.2 + wave * 1.4);
        }

        this.info.setText([
            '10,000 circles, drawn again every frame',
            ((this.triangles) ? 'as triangles' : 'as signed distance fields') + ': ' + Math.round(this.game.loop.actualFps) + ' fps',
            'Click to swap'
        ]);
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
