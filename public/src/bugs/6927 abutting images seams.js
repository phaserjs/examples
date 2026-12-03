//  #6927: Images placed edge to edge should have no gaps between them, however the Camera
//  is scrolled or zoomed. This moves the Camera to 200 positions over the seams, at fractions
//  of a pixel and at different zoom levels. Each position is drawn twice, over a magenta and then
//  a green background, and any pixel which changes shows the background through a gap.
//  Press G to open a 1 pixel gap, to see that the test finds it. Drag to scroll, wheel to zoom.
//
//  The game has `roundPixels` on. With the default `vertexRoundMode` of 'safeAuto', the images
//  which are scaled aren't rounded, but the ones which aren't scaled are, so the edges between
//  them can be up to half a pixel apart, and the test finds a few thin gaps. Press M to give all
//  of the images the mode 'fullAuto', so they are rounded in the same way, and test again.

const POSITIONS = 200;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('pic', 'assets/pics/a-new-link-to-the-past-by-ptimm.jpg');
    }

    create ()
    {
        //  The image is 1067 x 1500. The second row is scaled, so its edges are between texels.
        const width = 1067;
        const height = 1500;

        this.images = [];

        for (let y = 0; y < 2; y++)
        {
            for (let x = 0; x < 3; x++)
            {
                const image = this.add.image(x * width, y * height, 'pic').setOrigin(0);

                if (y === 1)
                {
                    image.setDisplaySize(width, 1234.5);
                }

                this.images.push(image);
            }
        }

        const camera = this.cameras.main;

        camera.setBackgroundColor(0xff00ff);
        camera.setBounds(0, 0, width * 3, height + 1234.5);

        this.zooms = [ 1, 0.75, 1.3, 2.37, 0.5, 1.111 ];

        this.info = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff', backgroundColor: '#000000' }).setScrollFactor(0);

        const gl = this.sys.renderer.gl;
        const size = this.scale.width * this.scale.height * 4;
        const first = new Uint8Array(size);
        const second = new Uint8Array(size);

        //  The game's postrender event comes after the renderer has drawn everything.
        this.game.events.on('postrender', () =>
        {
            if (!this.testing || this.frame === 0)
            {
                return;
            }

            const pass = (this.frame - 1) % 2;

            gl.readPixels(0, 0, this.scale.width, this.scale.height, gl.RGBA, gl.UNSIGNED_BYTE, (pass === 0) ? first : second);

            if (pass === 1)
            {
                for (let i = 0; i < size; i += 4)
                {
                    if (Math.abs(first[i + 1] - second[i + 1]) > 4)
                    {
                        this.positionsWithGaps++;
                        break;
                    }
                }
            }
        });

        this.input.on('pointermove', pointer =>
        {
            if (pointer.isDown)
            {
                this.testing = false;
                camera.scrollX -= (pointer.x - pointer.prevPosition.x) / camera.zoom;
                camera.scrollY -= (pointer.y - pointer.prevPosition.y) / camera.zoom;
            }
        });

        this.input.on('wheel', (pointer, over, dx, dy) =>
        {
            this.testing = false;
            camera.zoom = Phaser.Math.Clamp(camera.zoom - camera.zoom * 0.001 * dy, 0.5, 3);
        });

        this.input.keyboard.on('keydown-G', () =>
        {
            //  Move the middle column right by a pixel, and test again.
            this.images[1].x += 1;
            this.images[4].x += 1;
            this.startTest();
        });

        this.input.keyboard.on('keydown-M', () =>
        {
            const mode = (this.images[0].vertexRoundMode === 'safeAuto') ? 'fullAuto' : 'safeAuto';

            this.images.forEach(image => image.setVertexRoundMode(mode));
            this.startTest();
        });

        this.startTest();
    }

    startTest ()
    {
        this.frame = 0;
        this.positionsWithGaps = 0;
        this.testing = true;
    }

    update ()
    {
        const camera = this.cameras.main;
        const position = Math.floor(this.frame / 2);

        if (!this.testing || position === POSITIONS)
        {
            this.testing = false;
            camera.setBackgroundColor(0xff00ff);
            this.info.setText(`vertexRoundMode: ${this.images[0].vertexRoundMode}\nPositions with a gap: ${this.positionsWithGaps} of ${position}\nM: change vertexRoundMode and test again\nG: open a 1 pixel gap and test again\nDrag to scroll, wheel to zoom`);

            return;
        }

        if (this.frame % 2 === 0)
        {
            camera.zoom = this.zooms[position % this.zooms.length];

            //  Look at one of the seams, from a position which is a fraction of a pixel.
            camera.centerOn(1067 * (1 + (position % 2)) + Math.random() * 200 - 100, 1500 + Math.random() * 200 - 100);
            camera.setBackgroundColor(0xff00ff);
        }
        else
        {
            camera.setBackgroundColor(0x00ff00);
        }

        this.info.setText(`vertexRoundMode: ${this.images[0].vertexRoundMode}\nTesting ${position} of ${POSITIONS}, gaps so far: ${this.positionsWithGaps}`);

        this.frame++;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    roundPixels: true,
    scene: Example
};

const game = new Phaser.Game(config);
