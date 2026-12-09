//  rt.snapshot(callback) and rt.snapshotPixel(x, y, callback) on a Render Texture now return the Render Texture, as
//  snapshotArea does. Before, they returned its Dynamic Texture, so rt.snapshot(callback).setVisible(false) threw an
//  error. A Dynamic Texture's render() now returns the texture when there is nothing to draw. Before, it returned
//  nothing, so dynamicTexture.render().snapshot(callback) threw an error when nothing was drawn since the last render.

class Example extends Phaser.Scene
{
    create ()
    {
        const errors = [];

        const attempt = (name, fn) =>
        {
            try
            {
                return fn();
            }
            catch (error)
            {
                errors.push(`${name} threw: ${error.message}`);
            }
        };

        const rt = this.add.renderTexture(400, 420, 256, 256);

        rt.fill(0x40a040).render();

        const fromSnapshot = attempt('rt.snapshot', () => rt.snapshot(() => {}));
        const fromPixel = attempt('rt.snapshotPixel', () => rt.snapshotPixel(10, 10, () => {}));
        const fromArea = attempt('rt.snapshotArea', () => rt.snapshotArea(0, 0, 16, 16, () => {}));

        attempt('rt.snapshot chained', () => rt.snapshot(() => {}).setAngle(10));

        const texture = this.textures.addDynamicTexture('empty', 64, 64);

        //  Nothing has been drawn, so there is nothing to render
        const fromEmptyRender = attempt('texture.render', () => texture.render());
        const fromRender = attempt('texture.render chained', () => texture.render().fill(0xff0000).render());

        const checks = [
            { label: 'rt.snapshot returned the Render Texture', pass: fromSnapshot === rt },
            { label: 'rt.snapshotPixel returned the Render Texture', pass: fromPixel === rt },
            { label: 'rt.snapshotArea returned the Render Texture', pass: fromArea === rt },
            { label: 'a Game Object call chained on rt.snapshot ran', pass: rt.angle === 10 },
            { label: 'texture.render() with nothing to draw returned it', pass: fromEmptyRender === texture },
            { label: 'calls chained on an empty texture.render() ran', pass: fromRender === texture }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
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
