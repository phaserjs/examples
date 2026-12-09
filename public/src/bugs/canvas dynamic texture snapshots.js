//  In the Canvas Renderer, three snapshot fixes.
//  A snapshot of a Dynamic Texture larger than the game canvas now covers the whole texture. Before, it was cut to the
//  size of the game canvas, so a 1024 x 1024 texture in this 800 x 600 game gave an 800 x 600 image.
//  snapshotPixel on a Dynamic Texture now sends its callback a Color, at once. Before, it sent an Image of the pixel,
//  once the Image had loaded, so color.red was undefined.
//  renderer.snapshotCanvas(canvas, callback), with no area, now grabs the whole canvas. Before, its width and height
//  were NaN, so it grabbed an empty area.

class Example extends Phaser.Scene
{
    create ()
    {
        const renderer = this.sys.renderer;

        //  A 1024 x 1024 Dynamic Texture, red, with a yellow corner at the far end
        const big = this.textures.addDynamicTexture('big', 1024, 1024);

        big.fill(0xff0000).fill(0xffff00, 1, 896, 896, 128, 128).render();

        const bigSnapshot = new Promise(resolve => big.snapshot(image => resolve(image)));

        //  A small green Dynamic Texture, to read a pixel from
        const small = this.textures.addDynamicTexture('small', 64, 64);

        small.fill(0x00ff00).render();

        let pixel = null;
        let pixelAtOnce = false;

        small.snapshotPixel(10, 10, color =>
        {
            pixel = color;
        });

        pixelAtOnce = (pixel !== null);

        const pixelSnapshot = new Promise(resolve =>
        {
            if (pixel)
            {
                resolve(pixel);
            }
            else
            {
                small.snapshotPixel(10, 10, color => resolve(color));
            }
        });

        //  A 200 x 100 canvas, grabbed with no area given
        const canvasTexture = this.textures.createCanvas('plain', 200, 100);

        canvasTexture.context.fillStyle = '#0080ff';
        canvasTexture.context.fillRect(0, 0, 200, 100);
        canvasTexture.refresh();

        const canvasSnapshot = new Promise(resolve => renderer.snapshotCanvas(canvasTexture.canvas, image => resolve(image)));

        Promise.all([ bigSnapshot, pixelSnapshot, canvasSnapshot ]).then(([ bigImage, color, canvasImage ]) =>
        {
            const checks = [
                { label: 'the 1024 x 1024 texture gave a 1024 x 1024 snapshot', pass: !!bigImage && bigImage.width === 1024 && bigImage.height === 1024 },
                { label: 'snapshotPixel sent its callback a Color', pass: color instanceof Phaser.Display.Color },
                { label: 'snapshotPixel called its callback at once', pass: pixelAtOnce },
                { label: 'the pixel is green', pass: !!color && color.red === 0 && color.green === 255 && color.blue === 0 },
                { label: 'snapshotCanvas with no area gave a 200 x 100 image', pass: !!canvasImage && canvasImage.width === 200 && canvasImage.height === 100 }
            ];

            //  Show the big snapshot, at a quarter of its size: it should have a yellow corner at the bottom right
            if (bigImage)
            {
                this.textures.addImage('bigSnapshot', bigImage);
                this.add.image(400, 440, 'bigSnapshot').setScale(0.25);
            }

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        });
    }
}

const config = {
    type: Phaser.CANVAS,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
