//  rt.capture(gameObject) now draws a Game Object which is in a Container with the Container's transform, as it
//  appears in the game world, when no transform is given in the config, as the CaptureConfig docs say. Before, it was
//  drawn at its local position, as with transform: 'local', so here the yellow box was drawn at the top-left of the
//  Render Texture, rather than at 200 x 150 where the Container puts it.

class Example extends Phaser.Scene
{
    create ()
    {
        //  A 32 x 32 yellow box
        this.add.graphics().fillStyle(0xffff00).fillRect(0, 0, 32, 32).generateTexture('box', 32, 32).destroy();

        //  The box is at 0 x 0 in a Container at 200 x 150
        const container = this.add.container(200, 150);
        const box = this.add.image(0, 0, 'box');

        container.add(box);

        //  The Render Texture, outlined, beside it
        const rt = this.add.renderTexture(420, 150, 360, 300).setOrigin(0);

        this.add.rectangle(420, 150, 360, 300).setOrigin(0).setStrokeStyle(2, 0xffffff);

        rt.capture(box);
        rt.render();

        //  The transform capture uses for each config
        const local = rt.texture.startCapture(box, { transform: 'local' });

        rt.texture.finishCapture(box, local);

        const byDefault = rt.texture.startCapture(box, {});

        rt.texture.finishCapture(box, byDefault);

        const readPixel = (x, y) => new Promise(resolve => rt.snapshotPixel(x, y, color => resolve(color)));

        Promise.all([ readPixel(200, 150), readPixel(4, 4) ]).then(([ atWorld, atLocal ]) =>
        {
            const checks = [
                { label: 'with no transform, the Container\'s transform is used', pass: !!byDefault.transform && byDefault.transform.tx === 200 && byDefault.transform.ty === 150 },
                { label: 'with transform \'local\', it is not', pass: local.transform === undefined },
                { label: 'the box was drawn at 200 x 150 in the texture', pass: atWorld.alpha > 0 && atWorld.red === 255 && atWorld.green === 255 },
                { label: 'nothing was drawn at the top-left', pass: atLocal.alpha === 0 }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 470 + i * 28, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
