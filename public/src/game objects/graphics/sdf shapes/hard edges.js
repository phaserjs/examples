class Example extends Phaser.Scene
{
    preload ()
    {
        // this.load.setBaseURL('https://cdn.phaserfiles.com/v385');
        this.load.image('sky', 'assets/skies/bigsky.png');
    }

    create ()
    {
        //  This game is 200 x 150 pixels, shown at 4 times the size, so you can see every pixel.

        //  On the left, the edges of the shapes are smoothed across one pixel. This is the default.
        this.draw(this.add.graphics({ x: 50, y: 36 }));
        this.mask(50, 108, this.make.graphics({ x: 50, y: 108 }, false));

        //  On the right, `hardEdges` is set. Every pixel is either inside a shape or outside it.
        //  The shapes are still perfectly round: they are not cut into triangles.
        this.draw(this.add.graphics({ x: 150, y: 36, hardEdges: true }));
        this.mask(150, 108, this.make.graphics({ x: 150, y: 108 }, false).setHardEdges());

        this.add.text(50, 4, 'smooth', { font: '8px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);
        this.add.text(150, 4, 'hardEdges', { font: '8px Courier', fill: '#ffffff' }).setOrigin(0.5, 0);

        //  Show the pixels of the canvas as squares
        this.game.canvas.style.imageRendering = 'pixelated';
    }

    draw (graphics)
    {
        graphics.fillStyle(0xffcc00, 1);
        graphics.fillCircle(-24, 0, 16);

        graphics.lineStyle(2, 0xffffff, 1);
        graphics.strokeCircle(-24, 0, 16);

        graphics.fillStyle(0x33ccff, 1);
        graphics.fillRoundedRect(2, -14, 40, 28, 9);

        graphics.lineStyle(1, 0xff0066, 1);
        graphics.lineBetween(-40, 20, 40, 24);
    }

    //  A picture, seen through a mask made of a circle and a rounded rectangle.
    //  A mask with a hard edge is the usual reason to set `hardEdges`.
    mask (x, y, graphics)
    {
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(-18, 0, 24);
        graphics.fillRoundedRect(10, -20, 34, 40, 10);

        const image = this.add.image(x, y, 'sky').setDisplaySize(96, 60);

        image.enableFilters().filters.external.addMask(graphics);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 200,
    height: 150,
    zoom: 4,
    backgroundColor: '#1c2333',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
